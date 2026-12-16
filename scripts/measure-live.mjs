// Medição de laboratório reproduzível. Não representa INP de campo.
import {chromium} from "@playwright/test";
import {createServer} from "node:http";
import {mkdir,readFile,stat,writeFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const root=resolve(".");
const output=resolve("docs/apresentacao/atualizadas");
const name=process.argv[2]??"after";
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".webp":"image/webp",".avif":"image/avif",".jpg":"image/jpeg",".woff2":"font/woff2",".ttf":"font/ttf",".svg":"image/svg+xml"};
const server=createServer(async(req,res)=>{
 try{
  let file=resolve(root,"."+decodeURIComponent(new URL(req.url,"http://localhost").pathname));
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
  if((await stat(file)).isDirectory())file=resolve(file,"index.html");
  res.writeHead(200,{"Content-Type":mime[extname(file)]??"application/octet-stream"}).end(await readFile(file));
 }catch{if(!res.headersSent)res.writeHead(404);res.end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
let browser;
try{
 browser=await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
 const origin="http://127.0.0.1:"+server.address().port;
 const results=[];
 for(const profile of [{name:"desktop",width:1440,height:900,throttle:1},{name:"mobile",width:390,height:844,throttle:4}]){
  const context=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:1,reducedMotion:"no-preference"});
  const page=await context.newPage();
  const cdp=await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled",{cacheDisabled:true});
  await cdp.send("Emulation.setCPUThrottlingRate",{rate:profile.throttle});
  if(profile.name==="mobile")await cdp.send("Network.emulateNetworkConditions",{offline:false,latency:100,downloadThroughput:200000,uploadThroughput:93750});
  await page.addInitScript(()=>{
   const metrics={lcp:0,cls:0,eventMax:0};
   window.__mppMetrics=metrics;
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())metrics.lcp=e.startTime;}).observe({type:"largest-contentful-paint",buffered:true});}catch{/* navegador sem suporte */}
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(!e.hadRecentInput)metrics.cls+=e.value;}).observe({type:"layout-shift",buffered:true});}catch{/* navegador sem suporte */}
   try{new PerformanceObserver(list=>{for(const e of list.getEntries())if(e.interactionId)metrics.eventMax=Math.max(metrics.eventMax,e.duration);}).observe({type:"event",buffered:true,durationThreshold:16});}catch{/* navegador sem suporte */}
  });
  await page.goto(origin+"/index.html",{waitUntil:"load",timeout:60000});
  await page.getByRole("heading",{level:1}).filter({hasText:"Meus Primeiros Passos"}).waitFor();
  await page.waitForTimeout(2500);
  const load=await page.evaluate(()=>{
   const navigation=performance.getEntriesByType("navigation")[0],resources=performance.getEntriesByType("resource");
   return {lcpMs:Math.round(window.__mppMetrics.lcp)||null,cls:Number(window.__mppMetrics.cls.toFixed(4)),jsBytes:resources.filter(r=>/\.js(?:\?|$)/.test(r.name)).reduce((n,r)=>n+r.transferSize,0),resourceCount:resources.length,loadMs:Math.round(navigation.loadEventEnd)};
  });
  if(profile.name==="mobile"){
   const trigger=page.getByRole("button",{name:"Abrir menu"});if(await trigger.isVisible()){
    await trigger.click();await page.waitForTimeout(400);
    await page.keyboard.press("Escape");await page.waitForTimeout(400);
   }
  }
  const maxEvent=await page.evaluate(()=>window.__mppMetrics.eventMax||null);
  results.push({profile:profile.name,cpuThrottle:profile.throttle,network:profile.name==="mobile"?"100ms / 1.6 Mbps download / 0.75 Mbps upload":"local",...load,maxObservedInteractionMs:maxEvent});
  await context.close();
 }
 await mkdir(output,{recursive:true});
 await writeFile(resolve(output,"performance-"+name+".json"),JSON.stringify({revision:name,method:"Chromium estático, cache frio, uma execução por perfil; CLS da janela medida e maior duração de interação observada (não INP de campo)",results},null,2)+"\n");
 console.log(JSON.stringify(results));
}finally{await browser?.close();await new Promise(resolve=>server.close(resolve));}
