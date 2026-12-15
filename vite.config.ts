import {defineConfig} from "vite";
import react from "@vitejs/plugin-react";
export default defineConfig(({mode})=>({plugins:[react()],base:mode==="offline"?"./":"/",build:mode==="offline"?{modulePreload:false,outDir:"offline",emptyOutDir:true}:{}}));
