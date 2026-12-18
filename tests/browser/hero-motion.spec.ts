import { expect, test } from '@playwright/test';

test('hero e fotos só começam a aparecer quando encontram a tela', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const story = page.locator('.story-visual');
  const community = page.locator('.community-photo');
  await expect(story).toHaveAttribute('data-motion-pending', '');
  await expect(story).toHaveCSS('opacity', '0');
  await expect(community).toHaveCSS('opacity', '0');
  await expect(page.locator('.hero h1 .hero-word').first()).toHaveAttribute('data-hero-seen', 'true');
  await expect(page.locator('.hero h1 .hero-word').first()).toHaveCSS('opacity', '1');

  // Ao entrar, a primeira imagem parte de opacidade zero, e não de um quadro visível.
  await story.scrollIntoViewIfNeeded();
  await expect(story).toHaveAttribute('data-photo-seen', 'true');
  const frame = await story.evaluate(el => {
    const animation = el.getAnimations().find(a => a.effect instanceof KeyframeEffect);
    if (!animation || !(animation.effect instanceof KeyframeEffect)) return null;
    return animation.effect.getKeyframes()[0].opacity;
  });
  expect(Number(frame)).toBe(0);
  expect(frame).not.toBeNull();
  await expect(story).toHaveCSS('opacity', '1');
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await story.scrollIntoViewIfNeeded();
  await expect(story).toHaveCSS('opacity', '1');
  await expect(community).toHaveCSS('opacity', '0');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(community).toHaveCSS('opacity', '1');
  await expect(page.locator('[data-motion-pending]')).toHaveCount(0);
});

for (const width of [320, 390, 768, 1024, 1440]) {
  test(`hero decorado permanece legível em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const decorations = page.locator('.hero-decoration');
    await expect(decorations).toHaveCount(4);
    expect(await decorations.evaluateAll(async nodes => {
      const images = nodes as HTMLImageElement[];
      await Promise.all(images.map(img => img.decode()));
      return images.every(img => img.naturalWidth > 0 && img.alt === '');
    })).toBe(true);
    await expect(page.locator('.hero-small-photo img')).toHaveCSS('border-radius', '50%');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const heading = await page.locator('.hero h1').boundingBox();
    expect(heading!.x + heading!.width).toBeLessThanOrEqual(width + 1);
    await expect(page.locator('.hero-actions .button')).toBeVisible();
    await expect(page.locator('.hero-main-photo')).toHaveCSS('opacity', '1');
  });
}
