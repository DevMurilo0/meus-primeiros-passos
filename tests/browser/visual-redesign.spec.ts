import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('galeria filtra, navega por teclado e devolve o foco', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Semana Maluca', exact: true }).click();
  await expect(page.locator('.photo-print')).toHaveCount(3);
  const opener = page.getByRole('button', { name: 'Ampliar: A imaginação ganhou vida' });
  await opener.click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#photo-title')).toHaveText('Criar é uma aventura');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#photo-title')).toHaveText('A imaginação ganhou vida');
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(audit.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(opener).toBeFocused();
  await page.getByRole('button', { name: 'Todos os momentos' }).click();
  await expect(page.locator('.photo-print')).toHaveCount(6);
});

test('fotografias locais carregam e preferência de movimento reduzido é respeitada', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/');
  await expect(page.getByRole('button', { name: /Pausar movimento|Retomar movimento/ })).toHaveCount(0);
  await expect(page.getByText('O próximo passo é descobrir', { exact: true })).toHaveCount(0);
  await expect(page.locator('.hero-word').first()).toHaveCSS('opacity', '1');
  await page.locator('img').evaluateAll(async images => {
    const photos = images as HTMLImageElement[];
    for (const image of photos) image.loading = 'eager';
    await Promise.all(photos.map(image => image.decode()));
  });
  // A identidade institucional possui uma imagem própria em /assets/brand/.
  // Validar as fotografias da escola separadamente, sem exigir o mesmo caminho da logo.
  expect(await page.locator('img').evaluateAll(images => {
    const photos = (images as HTMLImageElement[])
      .filter(img => img.currentSrc.includes('/assets/school/'));
    return photos.length > 0 && photos.every(img => img.naturalWidth > 0);
  })).toBe(true);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(100);
  expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
  expect(errors).toEqual([]);
});


test('entrada editorial de fotos ocorre uma vez e preserva movimentos reduzidos', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  const story = page.locator('.story-visual');
  const community = page.locator('.community-photo');
  const gallery = page.locator('.photo-print').first();
  const discovery = page.locator('.discovery-picture');
  const explore = page.locator('.explore-card');

  await expect(story).toHaveAttribute('data-photo-motion', 'bloom');
  await expect(community).toHaveAttribute('data-photo-motion', 'swing');
  await expect(gallery).toHaveAttribute('data-photo-motion', 'cascade');
  await expect(discovery).toHaveAttribute('data-photo-motion', 'rise');
  await expect(explore).toHaveAttribute('data-photo-motion', 'lift');

  await story.scrollIntoViewIfNeeded();
  await expect(story).toHaveAttribute('data-photo-seen', 'true');
  await gallery.scrollIntoViewIfNeeded();
  await expect(gallery).toHaveAttribute('data-photo-seen', 'true');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForTimeout(100);
  expect(await story.evaluate(el => getComputedStyle(el.querySelector('img')!).opacity)).toBe('1');
  expect(await page.evaluate(() => document.getAnimations().filter(a => a.playState === 'running').length)).toBe(0);
});

for (const width of [390, 1366]) {
 test(`trilhas com pontas alinhadas em ${width}px`, async ({page})=>{
  await page.setViewportSize({width,height:844});
  await page.goto('/');
  const trails=page.locator('svg:has([data-trail-line])');
  await expect(trails).toHaveCount(4);
  const valid=await trails.evaluateAll(nodes=>nodes.every(svg=>{
   const line=svg.querySelector<SVGPathElement>('[data-trail-line]')!;
   const head=svg.querySelector<SVGPathElement>('[data-trail-head]')!;
   const end=line.getPointAtLength(line.getTotalLength());
   const prev=line.getPointAtLength(line.getTotalLength()-1);
   const tip=head.getPointAtLength(Math.hypot(24,8));
   const a=head.getPointAtLength(0), b=head.getPointAtLength(head.getTotalLength());
   const dot=(end.x-prev.x)*(end.x-(a.x+b.x)/2)+(end.y-prev.y)*(end.y-(a.y+b.y)/2);
   const box=head.getBBox();
   return Math.hypot(end.x-tip.x,end.y-tip.y)<.05&&dot>0&&box.x>=3&&box.x+box.width<=597;
  }));
  expect(valid).toBe(true);
 });
}

test('atividade Cor Azul aparece na galeria e leva à publicação original', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  const video=page.getByRole('link',{name:'Assistir: Descobrindo a cor azul no Instagram'});
  await expect(video).toBeVisible();
  await expect(video).toHaveAttribute('href','https://www.instagram.com/p/DJ6myLjgebw/');
  await page.getByRole('button',{name:'Atividades em sala',exact:true}).click();
  await expect(page.locator('.photo-print')).toHaveCount(0);
  await expect(video).toBeVisible();
  expect(await video.locator('img').evaluate(async (el:HTMLImageElement)=>{await el.decode(); return el.naturalWidth===445;})).toBe(true);
  await page.getByRole('button',{name:'Semana Maluca',exact:true}).click();
  await expect(video).toHaveCount(0);
  await expect(page.locator('.photo-print')).toHaveCount(3);
  await page.getByRole('button',{name:'Todos os momentos'}).click();
  await expect(video).toBeVisible();
  await expect(page.locator('.photo-print')).toHaveCount(6);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
