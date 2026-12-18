import { expect, test } from '@playwright/test';

test('rodapé informa autoria, localização, mapa e rota real', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('footer');
  const developer = footer.getByRole('link', { name: /Desenvolvido por Murilo Gabriel/i });
  await expect(developer).toBeVisible();
  await expect(developer).toHaveAttribute('href', 'https://murilogabriel.com.br');
  await expect(footer.getByText(/Rua São Sebastião, 59/)).toBeVisible();
  const route = footer.getByRole('link', { name: 'Ver Escola 01 no Google Maps' });
  await expect(footer.getByText('Loteamento Village da Serra', {exact:true})).toBeVisible();
  await expect(footer.getByText('Próximo ao Bar da Salada', {exact:true})).toBeVisible();
  await expect(footer.getByRole('link',{name:'Ver Escola 02 no Google Maps'})).toHaveAttribute('href',/Bar%20da%20Salada/);
  await expect(route).toHaveAttribute('href', /google.com\/maps\/search/);
  await expect(footer.getByText('Ilustração de localização · sem escala')).toBeVisible();
  await footer.getByRole('button', { name: 'Explorar mapa interativo' }).click();
  await expect(footer.getByTitle(/Mapa interativo da Escola/)).toHaveAttribute('src', /maps.google.com\/maps/);
  await expect(footer.getByRole('link', { name: /Abrir no Google Maps/ })).toHaveAttribute('href', /google.com\/maps\/search/);
  await footer.getByRole('button',{name:/Escola 02.*Village da Serra/}).click();
  await expect(footer.getByRole('button',{name:/Escola 02.*Village da Serra/})).toHaveAttribute('aria-pressed','true');
  await expect(footer.getByRole('button',{name:'Explorar mapa interativo'})).toBeVisible();
  await footer.getByRole('button',{name:'Explorar mapa interativo'}).click();
  await expect(footer.getByTitle(/Mapa interativo.*Escola 02/)).toHaveAttribute('src',/Bar%20da%20Salada/);
  await expect(page.getByRole('navigation', { name: 'Navegação principal' }).getByRole('link', { name: 'Onde estamos' })).toBeVisible();
});

test('seletor mantém navegação no cartão e direciona famílias para mapa, Instagram e matrículas', async ({ page }) => {
  await page.goto('/');
  const options = page.getByRole('group', { name: 'Escolher caminho para explorar' });
  const card = page.locator('.explore-card');
  const initialUrl = page.url();
  await expect(options.getByRole('button', { name: 'Conhecer a escola' })).toHaveAttribute('aria-pressed', 'true');
  await expect(card.getByRole('link', { name: 'Conhecer a escola' })).toHaveAttribute('href', '#localizacao');
  await options.getByRole('button', { name: 'Ver momentos reais' }).click();
  await expect(card.getByRole('heading', { name: 'Memórias que merecem ser vistas.' })).toBeVisible();
  await expect(card.getByRole('link', { name: 'Ver no Instagram' })).toHaveAttribute('href', 'https://www.instagram.com/escola_meus_primeiros_passos/');
  await expect(card.getByRole('link', { name: 'Ver no Instagram' })).toHaveAttribute('target', '_blank');
  await options.getByRole('button', { name: 'Informações sobre matrículas' }).click();
  await expect(card.getByRole('link', { name: 'Conversar pelo WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5581994219573');
  await expect(options.getByRole('button', { name: 'Explorar o portal' })).toHaveCount(0);
  await options.getByRole('button', { name: 'Conhecer a escola' }).click();
  expect(page.url()).toBe(initialUrl);
  await card.getByRole('link', { name: 'Conhecer a escola' }).click();
  await expect(page.locator('#localizacao')).toBeInViewport();
  await expect(page.getByRole('button', { name: 'O que posso explorar no Portal do Professor?' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Como saber mais sobre matrículas?' }).click();
  await expect(page.locator('#faq-2').getByRole('link', { name: 'Fale com a escola pelo WhatsApp' })).toHaveAttribute('href', 'https://wa.me/5581994219573');
});

test('menu principal mantém destinos e hover visível', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Navegação principal' });
  const link = nav.getByRole('link', { name: 'Nossa escola' });
  await link.hover();
  await expect(link).toHaveCSS('text-decoration-color', 'rgb(101, 84, 216)');
  await expect(nav.getByRole('link', { name: 'Onde estamos' })).toHaveAttribute('href', '#localizacao');
});

test('novo rodapé colorido remove o texto antigo e mantém destinos reais', async ({ page }) => {
  await page.goto('/');
  const footer = page.locator('footer');
  await expect(footer).not.toContainText('Proposta de experiência digital');
  await expect(footer.getByText(/Todo grande sonho/)).toBeVisible();
  await expect(footer.getByRole('navigation', { name: 'Links do rodapé' }).getByRole('link')).toHaveCount(5);
  await expect(footer.getByRole('link', { name: /Nos acompanhe no Instagram/ })).toHaveAttribute('href', /instagram.com\/escola_meus_primeiros_passos/);
  await expect(footer.locator('.footer-core')).toHaveCSS('background-color','rgb(36, 49, 61)');
});


test('descobertas e perguntas expandem e recolhem com animação', async ({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'no-preference'});
  await page.goto('/');
  const explore=page.getByRole('button',{name:'Explorar',exact:true});
  const old=page.locator('#discovery-0');
  const next=page.locator('#discovery-1');
  await explore.scrollIntoViewIfNeeded();
  await expect(old).toHaveAttribute('data-expanded','true');
  await explore.click();
  await expect(old).toHaveAttribute('inert','');
  await expect(next).toHaveAttribute('data-expanded','true');
  const moving=await next.evaluate(e=>e.getAnimations().some(a=>a.playState==='running'));
  expect(moving).toBe(true);
  await expect(next).toHaveCSS('opacity','1');
  await expect(old).toHaveCSS('grid-template-rows','0px');
  await expect(page.locator('.discovery-1 .discovery-image')).toHaveCSS('animation-name','discovery-swap-soft');
  await expect(explore).toHaveAttribute('aria-expanded','true');
  await page.getByRole('button',{name:'Como conhecer melhor a escola?'}).click();
  await expect(page.locator('#faq-1')).toHaveAttribute('data-expanded','true');
  await page.getByRole('button',{name:'Como conhecer melhor a escola?'}).click();
  await expect(page.locator('#faq-1')).toHaveAttribute('data-expanded','false');
  await page.emulateMedia({reducedMotion:'reduce'});
  await expect(next).toHaveCSS('transition-duration','0s');
});

test('contato abre WhatsApp; registros e conteúdo abrem Instagram', async ({page})=>{
  await page.setViewportSize({width:1440,height:900});
  await page.goto('/');
  const whatsapp = 'https://wa.me/5581994219573';
  const instagram = 'https://www.instagram.com/escola_meus_primeiros_passos/';
  await expect(page.locator('.desktop-nav').getByRole('link',{name:'Vamos conversar'})).toHaveAttribute('href',whatsapp);
  await expect(page.locator('.hero').getByRole('link',{name:'Vamos conversar'})).toHaveAttribute('href',whatsapp);
  await expect(page.getByRole('link',{name:'Converse sobre as turmas'})).toHaveAttribute('href',whatsapp);
  await expect(page.getByRole('link',{name:'Diga oi pelo WhatsApp'})).toHaveAttribute('href',whatsapp);
  await expect(page.getByRole('link',{name:/Converse pelo WhatsApp/})).toHaveAttribute('href',whatsapp);
  await expect(page.getByRole('link',{name:/Nos acompanhe no Instagram/})).toHaveAttribute('href',instagram);
  await expect(page.getByRole('link',{name:'Conheça nossa escola'})).toHaveAttribute('href',instagram);
  await expect(page.getByRole('link',{name:'Veja esse encontro'})).toHaveAttribute('href','https://www.instagram.com/p/DcHT8nZCUxI/');
  await expect(page.locator('#faq-0').getByRole('link',{name:'Fale com a escola pelo WhatsApp'})).toHaveAttribute('href',whatsapp);
  for (const link of await page.locator('a[href^="https://wa.me/"]').all()) await expect(link).toHaveAttribute('target','_blank');
});
