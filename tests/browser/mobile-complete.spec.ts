import {test,expect} from "@playwright/test";
import {mkdirSync} from "node:fs";
import type {Page} from "@playwright/test";
async function noOverflow(page:Page,step:string){
 await page.evaluate(()=>document.fonts.ready);
 const result=await page.evaluate(()=>({viewport:innerWidth,document:document.documentElement.scrollWidth}));
 expect(result.document,step).toBeLessThanOrEqual(result.viewport+1);
}
async function inside(page:Page,selector:string){
 const bounds=await page.locator(selector).first().boundingBox();expect(bounds,selector).not.toBeNull();
 const width=page.viewportSize()!.width;expect(bounds!.x,selector).toBeGreaterThanOrEqual(-1);expect(bounds!.x+bounds!.width,selector).toBeLessThanOrEqual(width+1);
}
for(const width of [320,390,600,768,1024,1440]){
 test(`responsividade integral ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:width<=600?740:900});await page.emulateMedia({reducedMotion:"reduce"});
  await page.goto("/");await noOverflow(page,"site");
  await expect(page.locator(".hero h1")).toContainText("Pequenos passos.");
  for(const selector of [".hero-copy",".hero-actions",".story-copy",".discovery-index",".stages-grid",".gallery-filters",".community-copy",".explore-options",".faq-list",".contact-bottom",".footer-visit-info",".footer-map",".footer-main-grid"]){await inside(page,selector);}
  if(width===320||width===390){await page.getByRole("button",{name:"Abrir menu"}).click();await expect(page.getByRole("dialog",{name:"Por onde vamos?"})).toBeVisible();await inside(page,".school-menu-panel");await page.keyboard.press("Escape");}
  await page.goto("/portal/notas?turma=c1");await noOverflow(page,"login");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
  await expect(page.getByRole("button",{name:"Notas",exact:true})).toBeVisible();await noOverflow(page,"tipo de registro");await page.getByRole("button",{name:"Notas",exact:true}).click();await expect(page.locator(".record-subject-card")).toHaveCount(7);await noOverflow(page,"disciplinas");await page.getByRole("button",{name:"Língua Portuguesa",exact:true}).click();
  await expect(page.locator(".grades-table tbody tr")).toHaveCount(18);await noOverflow(page,"notas");await inside(page,".score-input");
  if(width<=600){expect(await page.locator(".grades-table").evaluate(el=>getComputedStyle(el).display)).toBe("block");expect((await page.locator(".score-input").first().boundingBox())!.height).toBeGreaterThanOrEqual(44);}
  await page.getByRole("tab",{name:"Frequência",exact:true}).click();await expect(page.locator(".attendance-row")).toHaveCount(18);await noOverflow(page,"chamada");await inside(page,".attendance-choice");await page.getByRole("button",{name:"Todos presentes"}).click();await page.getByRole("button",{name:"Salvar nesta sessão"}).click();
  await page.getByText("Frequência acumulada da turma",{exact:true}).click();await noOverflow(page,"frequência acumulada");
  for(const route of ["/portal/painel","/portal/turmas","/portal/turmas/c1","/portal/alunos?turma=all","/portal/conteudos","/portal/calendario","/portal/resultados"]){await page.goto(route);await page.locator("main h1").waitFor();await noOverflow(page,route);}
  await page.goto("/portal/alunos?turma=all");await page.getByRole("button",{name:"Alice Almeida",exact:true}).click();await expect(page.getByRole("dialog")).toBeVisible();await inside(page,"dialog.modal");await page.getByRole("button",{name:"Boletim individual",exact:true}).click();await inside(page,"dialog.modal");await noOverflow(page,"boletim");await page.keyboard.press("Escape");
  if(width===320||width===390){mkdirSync("test-results/mobile-review",{recursive:true});await page.goto("/portal/notas?turma=c1&disciplina=portugues");await page.locator(".grades-table").waitFor();await page.screenshot({path:`test-results/mobile-review/notas-${width}.png`,fullPage:true});await page.goto("/");await page.screenshot({path:`test-results/mobile-review/home-${width}.png`,fullPage:true});}
 });
}
test("direção: cadastros e gestão no celular de 320px",async({page})=>{
 await page.setViewportSize({width:320,height:640});await page.goto("/portal/turmas");await page.getByRole("button",{name:/Direção.*Perfil de demonstração/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
 await page.getByRole("button",{name:"Criar turma",exact:true}).click();await inside(page,"dialog.modal");await noOverflow(page,"criar turma");await page.getByRole("dialog").getByRole("combobox",{name:"Série / etapa",exact:true}).selectOption("2º ano");await page.keyboard.press("Escape");
 await page.goto("/portal/admin");await noOverflow(page,"administração");await page.getByRole("button",{name:"Cadastrar professor",exact:true}).click();await inside(page,"dialog.modal");await page.keyboard.press("Escape");
 await page.goto("/portal/conteudos");await page.getByRole("button",{name:"Nova atividade",exact:true}).click();await inside(page,"dialog.modal");await noOverflow(page,"planejamento");await page.keyboard.press("Escape");
});
