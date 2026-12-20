import {chromium} from "@playwright/test";
import {createServer} from "node:http";
import {readFile,stat,mkdir} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";

// Simula Live Server: arquivos estáticos, sem Vite e sem fallback SPA.
const root=resolve(".");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".png":"image/png",".webp":"image/webp",".avif":"image/avif",".jpg":"image/jpeg",".woff2":"font/woff2",".ttf":"font/ttf",".svg":"image/svg+xml"};
const server=createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,"http://localhost").pathname);
  let file=resolve(root,"."+path);
  if(file!==root&&!file.startsWith(root+sep)){res.writeHead(403).end();return;}
  if((await stat(file)).isDirectory())file=resolve(file,"index.html");
  const content=await readFile(file);
  res.writeHead(200,{"Content-Type":types[extname(file)]??"application/octet-stream"}).end(content);
 }catch{res.writeHead(404).end();}
});
await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
let browser;
try{
 browser=await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE });
 const page=await browser.newPage();
 const errors=[];page.on("pageerror",e=>errors.push(e.message));
 const origin="http://127.0.0.1:"+server.address().port;
 const failed=[];page.on("response",res=>{if(res.url().startsWith(origin)&&res.status()>=400)failed.push(res.url());});
 const initial = await fetch(origin + '/index.html').then(response => response.text());
 if (!initial.includes('data-prerendered') || !initial.includes('Pequenos passos.')) {
  throw Error('HTML inicial sem o conteúdo institucional.');
 }
 await page.goto(origin+"/index.html");
 await page.getByRole("heading",{level:1}).filter({hasText:"Pequenos passos"}).waitFor();
 await page.locator(".site-header .brand-logo").evaluate(img=>img.decode());
 if(await page.getByText(/Pausar movimento|Retomar movimento|O próximo passo é descobrir/).count())throw Error("Controle removido ainda aparece.");
 const captures=resolve("docs/apresentacao/ajustes-menu");
 await mkdir(captures,{recursive:true});
 for(const width of [1366,390]){
  await page.setViewportSize({width,height:844});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto(origin+"/index.html");
  await page.evaluate(()=>document.fonts.ready);
  await page.locator("img").evaluateAll(async imgs=>{for(const img of imgs)img.loading="eager";await Promise.all(imgs.map(img=>img.decode()));});
  await page.screenshot({path:resolve(captures,`inicio-${width}.png`)});
  for(const section of ["hero","story","community","contact"]){
   const trail=page.locator(`.${section}-trail`);
   await trail.scrollIntoViewIfNeeded();
   await trail.screenshot({path:resolve(captures,`trilha-${section}-${width}.png`)});
  }
  if(width===390){
   await page.evaluate(()=>window.scrollTo(0,0));
   await page.getByRole("button",{name:"Abrir menu"}).click();
   await page.screenshot({path:resolve(captures,"menu-390.png")});
   await page.keyboard.press("Escape");
   await page.emulateMedia({reducedMotion:"no-preference"});
   await page.getByRole("button",{name:"Abrir menu"}).click();
   const mobileMenu = page.locator("#mobile-nav");
   const panel = mobileMenu.locator(".school-menu-panel");
   await panel.evaluate(el => {
    const [entrance] = el.getAnimations();
    if (!entrance) throw Error("Animação lateral ausente");
    entrance.pause();
    entrance.currentTime = 80;
    if (el.getBoundingClientRect().left <= 12 || el.closest("dialog").scrollLeft !== 0) {
     throw Error("A entrada não deslizou pela direita.");
    }
   });
   await page.screenshot({path:resolve(captures,"menu-entrada-390.png")});
   await panel.evaluate(el => el.getAnimations().forEach(animation => animation.finish()));
   await page.getByRole("button",{name:"Fechar menu"}).click();
   await panel.evaluate(el => {
    const [exit] = el.getAnimations();
    if (!exit) throw Error("Animação de saída ausente");
    exit.pause();
    exit.currentTime = Number(exit.effect.getTiming().duration) / 2;
    if (el.getBoundingClientRect().left <= 12) throw Error("A saída não deslizou pela direita.");
   });
   await page.screenshot({path:resolve(captures,"menu-saida-390.png")});
   await panel.evaluate(el => el.getAnimations().forEach(animation => animation.play()));
   await mobileMenu.waitFor({state:"hidden"});
   if (await page.evaluate(() => document.documentElement.style.overflow === "hidden")) {
    throw Error("O fechamento deixou a rolagem bloqueada.");
   }
  }
 }
 await page.setViewportSize({width:1280,height:720});
 await page.goto(origin+"/index.html");
 await page.locator(".desktop-nav").getByRole("link",{name:"Nossa escola"}).click();
 if(new URL(page.url()).pathname!=="/index.html"||!["","#/"].includes(new URL(page.url()).hash))throw Error("Âncora institucional alterou a rota.");
 await page.getByRole("link",{name:"Portal Escolar",exact:true}).first().click();
 await page.getByRole("link",{name:/Portal do Professor/}).click();
 await page.getByRole("button",{name:/Marina Oliveira/}).click(); await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("heading",{level:1}).filter({hasText:"Marina"}).waitFor();
 if(!page.url().includes("/index.html#/portal/painel"))throw Error("Rota não usa hash: "+page.url());
 await page.getByRole("link",{name:"Notas e frequência",exact:true}).click();
 await page.getByRole("heading",{name:"Escolha uma turma"}).waitFor();
 await page.getByRole("link",{name:/Abrir registros de.*Girassol/}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
 await page.getByRole("button",{name:"Notas",exact:true}).click();await page.getByRole("button",{name:"Língua Portuguesa",exact:true}).click();
 await page.getByRole("textbox",{name:"Atividade de Alice Almeida",exact:true}).waitFor();
 await page.getByRole("link",{name:"Minhas turmas",exact:true}).click();
 await page.getByRole("link",{name:"Ver todos os meus alunos",exact:true}).click();
 await page.getByRole("textbox",{name:"Pesquisar aluno pelo nome"}).fill("Alice");
 await page.getByRole("button",{name:"Alice Almeida",exact:true}).waitFor();
 await page.getByRole("textbox",{name:"Pesquisar aluno pelo nome"}).fill("");
 await page.getByRole("button",{name:"Cadastrar aluno"}).click();
 await page.getByLabel("Nome completo").fill("Aluno Teste Live Server");
 await page.getByRole("button",{name:"Salvar aluno"}).click();
 await page.getByRole("button",{name:"Aluno Teste Live Server",exact:true}).waitFor();
 await page.reload();
 await page.getByRole("heading",{name:"Cada aluno, uma história."}).waitFor();
 await page.getByRole("button",{name:"Sair da conta"}).click();
 await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click(); await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("link",{name:"Administração",exact:true}).click();
 await page.getByRole("heading",{name:"Administração"}).waitFor();
 await page.getByRole("button",{name:"Sair da conta"}).click();
 // Testa o mesmo HTML da raiz em celular, sem depender de Vite.
 await page.goto(origin+"/index.html#localizacao");
 await page.waitForFunction(() => document.getElementById('localizacao')?.getBoundingClientRect().top < innerHeight);
 await page.setViewportSize({width:390,height:844});
 await page.goto(origin+"/index.html");
 await page.getByRole("button",{name:"Abrir menu"}).click();
 const mobile=page.getByRole("dialog",{name:"Por onde vamos?"});
 await mobile.getByRole("link",{name:"Vamos conversar"}).click();
 await mobile.waitFor({state:"hidden"});
 if(new URL(page.url()).pathname!=="/index.html")throw Error("Menu alterou a entrada HTML.");
 await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
 await page.getByRole("button",{name:"Abrir menu"}).click();
 await mobile.getByRole("link",{name:/Portal Escolar/}).click();
 await page.getByRole("heading",{name:"Portal Escolar."}).waitFor();
 // A entrada interna também deve funcionar servida por HTTP.
 await page.goto(origin+"/offline/index.html");
 await page.getByRole("heading",{level:1}).filter({hasText:"Pequenos passos"}).waitFor();
 await page.locator(".site-header .brand-logo").evaluate(img=>img.decode());
 if(errors.length||failed.length)throw Error([...errors,...failed].join("\n"));
 console.log("Live Server simulado: homepage, imagens, navegação, recarga e gestão aprovadas.");
}finally{
 await browser?.close();await new Promise(resolve=>server.close(resolve));
}
