import { expect, test } from "@playwright/test";

test("marca real da escola aparece na homepage, no portal e no favicon", async ({ page, request }) => {
  const asset = await request.get("/assets/brand/logo-mpp-colorido.webp");
  expect(asset.ok()).toBeTruthy();
  expect(asset.headers()["content-type"]).toContain("image/webp");

  await page.goto("/");
  const top = page.locator(".site-header .brand-logo");
  const bottom = page.locator(".site-footer .brand-logo");
  await expect(page.locator(".site-header .brand-sticker")).toHaveCount(1);
  await expect(page.locator(".site-header .brand-sticker-paper")).toBeVisible();
  await expect(top).toHaveAttribute("src", "/assets/brand/logo-mpp-colorido.webp");
  expect((await top.boundingBox())!.width).toBeGreaterThan(200);
  for (const logo of [top, bottom]) {
    await expect(logo).toBeVisible();
    expect(await logo.evaluate(async (el) => {
      const img = el as HTMLImageElement;
      await img.decode();
      return img.naturalWidth === 1465 && img.naturalHeight === 1073;
    })).toBe(true);
  }

  await page.goto("/portal");
  await expect(page.locator(".entry-art .brand-logo")).toBeVisible();
  await expect(page.locator(".entry-art .brand-logo")).toHaveAttribute("src", "/assets/brand/logo-mpp-colorido.webp");
  await page.goto("/portal/painel");
  await page.getByRole("button",{name:/Marina Oliveira/}).click(); await page.getByRole("button",{name:"Entrar",exact:true}).click();
  await expect(page.locator(".sidebar .brand-logo")).toBeVisible();
  await expect(page.locator(".sidebar .brand-logo")).toHaveAttribute("src", "/assets/brand/logo-mpp-colorido.webp");
  await expect(page.locator("link[rel='icon']")).toHaveAttribute("href", "/assets/brand/logo-mpp.png");
});
