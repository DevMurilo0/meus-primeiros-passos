import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for(const width of [360,768,1366]){
 test(`hero institucional e acesso ao diário em ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});await page.emulateMedia({reducedMotion:"reduce"});await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toHaveText("Escola Meus Primeiros Passos");
  await expect(page.locator(".hero-motto")).toContainText("Aprender com amor e propósito.");
  await expect(page.getByRole("link",{name:"Conheça a escola",exact:true})).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  const fit=await page.locator(".hero-school-name .hero-word").evaluateAll(nodes=>nodes.every(node=>node.scrollWidth<=node.clientWidth+2));expect(fit).toBe(true);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  if(width===1366){const audit=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(audit.violations).toEqual([]);}
  await page.goto("/portal/turmas/c1");await page.getByRole("button",{name:/Marina Oliveira/}).click();await page.getByRole("button",{name:"Entrar",exact:true}).click();
  const entry=page.getByRole("link",{name:"Abrir registros",exact:true});await expect(entry).toBeVisible();expect((await entry.boundingBox())?.height??0).toBeGreaterThanOrEqual(60);
  const students=page.getByRole("region",{name:"Lista de alunos da turma"});await expect(students).toBeVisible();expect((await entry.boundingBox())!.y).toBeLessThan((await students.boundingBox())!.y);
  await expect(students.locator("tbody tr")).toHaveCount(18);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await entry.click();await expect(page.getByRole("button",{name:"Notas",exact:true})).toBeVisible();await expect(page.getByRole("button",{name:"Frequência",exact:true})).toBeVisible();
 });
}
