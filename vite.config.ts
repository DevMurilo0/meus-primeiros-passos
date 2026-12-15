import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";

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
       .replace(/<!-- hero-image-preload -->[\s\S]*?<!-- \/hero-image-preload -->/,"")
       .replace(/<!-- live-server-entry -->[\s\S]*?<!-- \/live-server-entry -->/,'<script type="module" src="/src/main.tsx"></script>');
     }
    }
   },
   {
    name:"mpp-hero-image-preload",
    transformIndexHtml:{order:"post",handler(html){
     const prefix=portable?".":"";
     return html.replace("</head>",`<link rel="preload" as="image" href="${prefix}/assets/school/corrida-em-familia-600.webp" imagesrcset="${prefix}/assets/school/corrida-em-familia-400.webp 400w, ${prefix}/assets/school/corrida-em-familia-600.webp 600w, ${prefix}/assets/school/corrida-em-familia-900.webp 900w, ${prefix}/assets/school/corrida-em-familia.webp 1200w" imagesizes="(max-width: 600px) 84vw, (max-width: 900px) 55vw, 600px" fetchpriority="high" />\n</head>`);
    }}
   },
   react()
  ],
  base:portable?"./":"/",
  build:portable?{modulePreload:false,outDir:"offline",emptyOutDir:true}:{}
 };
});
