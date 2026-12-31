import {defineConfig,loadEnv} from "vite";
import react from "@vitejs/plugin-react";
import { heroPhotoSizes, heroPhotoSources } from "./src/shared/hero-photo";

// O HTML da raiz funciona também em servidores estáticos (Live Server).
// No Vite, substituir a entrada compilada pela entrada fonte antes do processamento.
export default defineConfig(({mode})=>{
 const portable=mode==="offline";
 const env=loadEnv(mode,process.cwd(),["VITE_MPP_","VITE_SUPABASE_"]);
 const selected=env.VITE_MPP_MODE || "demo";
 if(!["demo","real"].includes(selected)) throw new Error("VITE_MPP_MODE deve ser demo ou real.");
 const real=!portable&&selected==="real";
 // Reject administrative keys before Vite can inline them in a browser bundle.
 if(real){
  const url=env.VITE_SUPABASE_URL?.replace(/\/$/,"");
  const key=env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const local=url==="http://127.0.0.1:54321";
  if(url&&!local&&url!=="https://rovvkmykqqbihfaimdlf.supabase.co") throw new Error("URL Supabase fora da MPP.");
  let localAnon=false;
  if(local&&key?.split(".").length===3){
   try{localAnon=JSON.parse(Buffer.from(key.split(".")[1],"base64url").toString("utf8")).role==="anon";}catch{/* invalid */}
  }
  if(key&&!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key)&&!localAnon) throw new Error("Chave Supabase não publicável; build cancelado.");
 }
 return {
  define: { __MPP_REAL__: JSON.stringify(real) },
  plugins:[
   {
    name:"mpp-mode-isolation",
    generateBundle(_options,bundle){
     for(const chunk of Object.values(bundle)){
      if(chunk.type!=="chunk") continue;
      for(const id of Object.keys(chunk.modules)){
       const path=id.replaceAll("\\","/");
       const forbidden=real ? /\/src\/(features\/(demo|family)\/|pages\/(Portal|FamilyPortal)\.tsx)/ : /(@supabase\/|\/src\/(lib\/supabase\/|features\/(real|auth|academic)\/))/;
       if(forbidden.test(path)) this.error("MPP: módulo de outro modo no bundle: "+path);
      }
     }
    }
   },
   {
    name:"mpp-static-preview-entry",
    transformIndexHtml:{
     order:"pre",
     handler(html){
      return html
       .replace('data-preview-base="./offline"',portable?'data-preview-base="."':"")
       .replaceAll('href="./public/','href="/')
       .replaceAll('href="./offline/fonts/','href="/fonts/')
       .replace(/<!-- live-home -->[\s\S]*?<!-- \/live-home -->/, '<!-- live-home --><div id="root"></div><!-- /live-home -->')
       .replace(/<!-- live-route -->[\s\S]*?<!-- \/live-route -->/, portable ? '$&' : '')
       .replace(/<!-- live-server-entry -->[\s\S]*?<!-- \/live-server-entry -->/, '<script type="module" src="/src/main.tsx"></script>')
       .replace(/<!-- hero-image-preload -->[\s\S]*?<!-- \/hero-image-preload -->/,"");
     }
    }
   },
   {
    name:"mpp-hero-image-preload",
    transformIndexHtml:{order:"post",handler(html){
     const prefix=portable?".":"";
     const preload = `<link rel="preload" as="image" type="image/webp" href="${prefix}/assets/brand/logo-mpp-colorido.webp" fetchpriority="high" />\n<link rel="preload" as="image" type="image/avif" imagesrcset="${heroPhotoSources(prefix, 'avif')}" imagesizes="${heroPhotoSizes}" fetchpriority="high" />`;
     return html.replace("</head>", `<!-- hero-image-preload -->
${preload}
<!-- /hero-image-preload -->
</head>`);
    }}
   },
   react()
  ],
  // O HTML versionado aponta para o bundle; em desenvolvimento, examine a entrada fonte.
  optimizeDeps: { entries: ['src/main.tsx'] },
  base:portable?"./":"/",
  build:portable?{modulePreload:false,outDir:"offline",emptyOutDir:true}:{}
 };
});
