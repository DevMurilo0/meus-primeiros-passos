import {test,expect} from "@playwright/test";
for(const [width,height] of [[920,701],[1366,768],[390,640],[320,568]]){
 test(`seletor de portais cabe na tela ${width}×${height}`,async({page})=>{
  await page.setViewportSize({width,height});await page.goto("/portal-escolar");await page.evaluate(()=>document.fonts.ready);
  await expect(page.getByRole("heading",{name:"Portal Escolar."})).toBeVisible();
  await expect(page.getByRole("link",{name:/Portal do Professor/})).toBeVisible();
  await expect(page.getByRole("link",{name:/Portal do Aluno/})).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight+1&&document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
  const warning=await page.locator(".access-demo").boundingBox();expect(warning!.y+warning!.height).toBeLessThanOrEqual(height);
 });
}
