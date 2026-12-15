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
       .replace(/<!-- live-server-entry -->[\s\S]*?<!-- \/live-server-entry -->/,'<script type="module" src="/src/main.tsx"></script>');
     }
    }
   },
   react()
  ],
  base:portable?"./":"/",
  build:portable?{modulePreload:false,outDir:"offline",emptyOutDir:true}:{}
 };
});
