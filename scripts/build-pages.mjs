import { spawnSync } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";

const { VITE_MPP_MODE, VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY } = process.env;

// Fail closed: only the independently hosted, synthetic MPP portal is built here.
if (VITE_MPP_MODE !== "real") {
  throw new Error("Pages: configure VITE_MPP_MODE=real explicitamente.");
}
if (VITE_SUPABASE_URL !== "https://rovvkmykqqbihfaimdlf.supabase.co") {
  throw new Error("Pages: configure a URL HTTPS do projeto exclusivo da MPP.");
}
if (!/^sb_publishable_[A-Za-z0-9_-]+$/.test(VITE_SUPABASE_PUBLISHABLE_KEY ?? "")) {
  throw new Error("Pages: configure somente a chave publishable do Supabase.");
}

const build = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"], {
  stdio: "inherit",
  env: process.env,
});
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

// Cloudflare Pages' SPA fallback serves /index.html for unmatched paths
// when a top-level 404.html is absent. Do not shadow assets with redirects.
if (!existsSync("dist/index.html") || existsSync("dist/404.html")) {
  throw new Error("Pages: saída incompatível com o fallback SPA.");
}
if (existsSync("dist/_headers") || existsSync("dist/_redirects")) {
  throw new Error("Pages: configuração de headers/redirects inesperada; revise antes de publicar.");
}
// The synthetic portal is for presentation, not search indexing.
writeFileSync("dist/_headers", "/*\n  X-Robots-Tag: noindex, nofollow\n");
console.log("Pages: build real preparado em dist; fallback SPA habilitado e noindex configurado.");
