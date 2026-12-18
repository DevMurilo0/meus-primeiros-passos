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

const firstScreenSizes = [
  [320, 568], [360, 640], [390, 740], [390, 844], [412, 915],
  [600, 800], [768, 800], [768, 1024], [960, 900], [1024, 768],
  [1200, 600], [1280, 720], [1366, 768], [1440, 900], [1672, 941], [1920, 1080], [667, 375], [844, 390],
];

for (const [width, height] of firstScreenSizes) {
  test(`hero inteiro na primeira tela em ${width} × ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    const outside = await page.locator('.hero, .hero [data-hero-motion], .hero figcaption, .site-header .brand-sticker').evaluateAll(nodes => {
      return nodes.flatMap(node => {
        const box = node.getBoundingClientRect();
        return box.left < -1 || box.top < -1 || box.right > innerWidth + 1 || box.bottom > innerHeight + 1
          ? [`${node.getAttribute("class")}: ${Math.round(box.left)}, ${Math.round(box.top)}, ${Math.round(box.right)}, ${Math.round(box.bottom)}`]
          : [];
      });
    });
    expect(outside).toEqual([]);
    const layout = await page.evaluate(() => {
      const brand = document.querySelector('.site-header .brand-sticker')!.getBoundingClientRect();
      const heading = document.querySelector('.hero h1')!.getBoundingClientRect();
      const rainbow = document.querySelector('.hero-decoration-rainbow')!.getBoundingClientRect();
      const location = document.querySelector('.hero-location')!.getBoundingClientRect();
      const overlaps = (a: DOMRect, b: DOMRect) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      return { clearHeading: brand.bottom <= heading.top, clearLocation: !overlaps(rainbow, location) };
    });
    expect(layout).toEqual({ clearHeading: true, clearLocation: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('todos os elementos do hero concluem a entrada sem rolar a página', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 740 });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const elements = page.locator('.hero [data-hero-motion], .brand-sticker[data-hero-motion]');
  await expect(elements.first()).toHaveAttribute('data-hero-seen', 'true');
  await expect(page.locator('.hero [data-hero-motion][data-motion-pending], .brand-sticker[data-motion-pending]')).toHaveCount(0);
  await expect.poll(() => elements.evaluateAll(nodes => nodes.every(node => getComputedStyle(node).opacity === '1'))).toBe(true);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});

test('entrada em sequência com bolhas, sem flashes antes do atraso', async ({page})=>{
  await page.setViewportSize({width:390,height:740});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const elements=page.locator('[data-hero-motion]');
  await expect(elements).toHaveCount(18);
  await expect(page.locator('[data-hero-motion][data-motion-pending]')).toHaveCount(0);
  const timing=await elements.evaluateAll(nodes=>nodes.map(node=>{
    const a=node.getAnimations().find(a=>a.effect instanceof KeyframeEffect);
    return {delay:Number(node.getAttribute('data-hero-delay')),actual:a?.effect?.getTiming().delay,opacity:Number(getComputedStyle(node).opacity)};
  }).sort((a,b)=>a.delay-b.delay));
  expect(timing.map(x=>x.delay)).toEqual(Array.from({length:18},(_,i)=>i*135));
  expect(timing.at(-1)?.opacity).toBe(0);
  expect(timing.at(-1)?.actual).toBe(2295);
  await expect(page.locator('[data-hero-burst]').first()).toBeAttached();
  await expect.poll(()=>elements.evaluateAll(nodes=>nodes.every(node=>getComputedStyle(node).opacity==='1'))).toBe(true);
  await expect(page.locator('[data-hero-burst]')).toHaveCount(0);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.reload();
  await expect(page.locator('[data-hero-burst]')).toHaveCount(0);
  expect(await elements.evaluateAll(nodes=>nodes.every(node=>getComputedStyle(node).opacity==='1'))).toBe(true);
});
