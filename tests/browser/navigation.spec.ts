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
 await trigger.click();
 await page.context().route('https://wa.me/**', route => route.fulfill({contentType:'text/html',body:'<h1>WhatsApp</h1>'}));
 const conversation = menu.getByRole("link",{name:"Vamos conversar"});
 await expect(conversation).toHaveAttribute("href","https://wa.me/5581994219573");
 const [chat] = await Promise.all([page.waitForEvent("popup"), conversation.click()]);
 await expect(chat).toHaveURL("https://wa.me/5581994219573");
 await chat.close();
 await expect(menu).toBeHidden();await expect(trigger).toBeFocused();
 await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
 await trigger.click();await menu.getByRole("link",{name:/Portal do Professor/}).click();await expect(page.getByRole("heading",{name:"Portal do Professor"})).toBeVisible();
});

test("menu sai da posição atual quando a entrada é interrompida", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Abrir menu" });
  const menu = page.getByRole("dialog", { name: "Por onde vamos?" });
  await trigger.click();

  const position = await menu.evaluate(element => {
    const panel = element.querySelector<HTMLElement>(".school-menu-panel")!;
    const entrance = panel.getAnimations()[0];
    entrance.pause();
    entrance.currentTime = 50;
    const before = panel.getBoundingClientRect().left;
    const scroll = element.scrollLeft;
    element.dispatchEvent(new Event("cancel", { cancelable: true }));
    const after = panel.getBoundingClientRect().left;
    const exit = panel.getAnimations()[0];
    exit.pause();
    exit.currentTime = Number(exit.effect!.getTiming().duration) * .8;
    const leaving = panel.getBoundingClientRect().left;
    exit.play();
    return { before, after, scroll, leaving };
  });
  expect(position.scroll).toBe(0);
  expect(position.before).toBeGreaterThan(100);
  expect(Math.abs(position.after - position.before)).toBeLessThan(2);
  expect(position.leaving).toBeGreaterThan(position.before);
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
});

test("repetição, mudança de largura e movimento reduzido liberam o diálogo", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Abrir menu" });
  const menu = page.getByRole("dialog", { name: "Por onde vamos?" });

  for (let i = 0; i < 3; i++) {
    await trigger.click();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
  }

  await trigger.click();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(menu).toBeHidden();
  await expect(page.getByRole("navigation", { name: "Navegação principal" })).toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).toBe("");

  await page.setViewportSize({ width: 320, height: 480 });
  await trigger.click();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => menu.evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
  await menu.getByRole("button", { name: "Fechar menu" }).click();
  await expect(menu).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
});
