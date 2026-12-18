import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
import { heroPhotoSizes, heroPhotoSources } from "./src/shared/hero-photo";

// O HTML da raiz funciona também em servidores estáticos (Live Server).
// No Vite, substituir a entrada compilada pela entrada fonte antes do processamento.
export default defineConfig(({mode})=>{
 const portable=mode==="offline";
 return {
  plugins:[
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
