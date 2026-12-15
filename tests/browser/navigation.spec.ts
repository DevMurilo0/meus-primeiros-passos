import {test,expect} from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
for(const width of [320,360,390,430,768,959,960,1024,1280,1366,1440,1920]){
 test(`cabeçalho responsivo em ${width}px`,async({page})=>{
  await page.setViewportSize({width,height:900});
  await page.goto("/");
  await expect(page.getByRole("heading",{level:1})).toBeVisible();
  await page.evaluate(()=>document.fonts.ready);
  const trigger=page.getByRole("button",{name:"Abrir menu"});
  const desktop=page.getByRole("navigation",{name:"Navegação principal"});
  if(width>=960){
   await expect(trigger).toBeHidden();
   await expect(desktop.getByRole("link",{name:"Vamos conversar"})).toBeVisible();
   await expect(page.locator(".site-header .portal-link")).toBeVisible();
   const overlaps=await page.locator(".site-header").evaluate(el=>{const nodes=[...el.querySelectorAll(".brand,.desktop-nav a,.portal-link")].map(x=>x.getBoundingClientRect());return nodes.some((r,i)=>nodes.slice(i+1).some(s=>r.left<s.right&&r.right>s.left&&r.top<s.bottom&&r.bottom>s.top));});
   expect(overlaps).toBe(false);
  }else{
   await expect(desktop).toBeHidden();
   await expect(trigger).toBeVisible();
   const fits=await trigger.evaluate(el=>{const box=el.getBoundingClientRect(),header=el.closest('.site-header')!.getBoundingClientRect();return box.right<=header.right+1&&[...el.children].every(child=>{const r=child.getBoundingClientRect();return r.left>=box.left&&r.right<=box.right;});});expect(fits).toBe(true);
   await trigger.click();
   const modal=page.getByRole("dialog",{name:"Por onde vamos?"});
   await expect(modal).toBeVisible();
   await expect(modal.getByRole("link",{name:"Vamos conversar"})).toBeVisible();
   expect(await page.evaluate(()=>document.documentElement.style.overflow)).toBe("hidden");
   await page.keyboard.press("Escape");
   await expect(modal).toBeHidden();
   await expect(trigger).toBeFocused();
  }
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 });
}
test("menu mobile: animação, teclado, acessibilidade, clique externo e seleção",async({page})=>{
 await page.setViewportSize({width:390,height:844});await page.emulateMedia({reducedMotion:"no-preference"});
 await page.goto("/");
 const trigger=page.getByRole("button",{name:"Abrir menu"});
 await trigger.click();const menu=page.getByRole("dialog",{name:"Por onde vamos?"});await expect(menu).toBeVisible();
 await expect(menu.getByRole("button",{name:"Fechar menu"})).toBeFocused();
 await page.keyboard.press("Shift+Tab");await expect(menu.getByRole("link",{name:/Portal do Professor/})).toBeFocused();
 await page.keyboard.press("Tab");await expect(menu.getByRole("button",{name:"Fechar menu"})).toBeFocused();
 const item = menu.getByRole("link", { name: "Nossa escola" });
 await item.hover();
 await expect(item).toHaveCSS("background-color", "rgb(238, 228, 248)");
 const audit=await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21aa"]).analyze();expect(audit.violations).toEqual([]);
 await menu.getByRole("button",{name:"Fechar menu"}).click();await expect(menu).toHaveAttribute("data-phase","closing");await expect(menu).toBeHidden();
 await trigger.click();await page.mouse.click(2,2);await expect(menu).toBeHidden();
 await trigger.click();await menu.getByRole("link",{name:"Vamos conversar"}).click();await expect(menu).toBeHidden();await expect(page.locator("#contato")).toBeFocused();
 await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
 await trigger.click();await menu.getByRole("link",{name:/Portal do Professor/}).click();await expect(page.getByRole("heading",{name:"Portal do Professor"})).toBeVisible();
});

test("menu usa deslocamento lateral, balanço e saída completa",async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.emulateMedia({reducedMotion:"no-preference"});
 await page.goto("/");
 await page.getByRole("button",{name:"Abrir menu"}).click();
 const panel=page.locator(".school-menu-panel");
 const frames=await panel.evaluate(el=>{
  const anim=el.getAnimations().find(a=>a instanceof CSSAnimation&&a.animationName==="school-menu-in");
  return (anim?.effect as KeyframeEffect|undefined)?.getKeyframes().map(f=>f.transform)??[];
 });
 expect(frames[0]).toContain("translate3d");expect(frames[1]).toContain("-9px");
 await expect(panel).toHaveCSS("animation-duration", "0.76s");
 await page.getByRole("button",{name:"Fechar menu"}).click();
 await expect(page.locator("#mobile-nav")).toHaveAttribute("data-phase","closing");
 const closing=await panel.evaluate(el=>{
  const anim=el.getAnimations().find(a=>a instanceof CSSAnimation&&a.animationName==="school-menu-out");
  return (anim?.effect as KeyframeEffect|undefined)?.getKeyframes().map(f=>f.transform)??[];
 });
 expect(closing.at(-1)).toContain("translate3d");
 await expect(panel).toHaveCSS("animation-duration", "0.56s");
 await expect(page.getByRole("dialog",{name:"Por onde vamos?"})).toBeHidden();
 await expect(page.getByRole("button",{name:"Abrir menu"})).toBeFocused();
});
