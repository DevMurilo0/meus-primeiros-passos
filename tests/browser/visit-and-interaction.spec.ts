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

test('seletor muda conteúdo e destino, permitindo explorar o portal', async ({ page }) => {
  await page.goto('/');
  const options = page.getByRole('group', { name: 'Escolher caminho para explorar' });
  await expect(options.getByRole('button', { name: 'Conhecer a escola' })).toHaveAttribute('aria-pressed', 'true');
  await options.getByRole('button', { name: 'Ver momentos reais' }).click();
  await expect(page.getByRole('heading', { name: 'Memórias que merecem ser vistas.' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir o álbum' })).toHaveAttribute('href', '#momentos');
  await options.getByRole('button', { name: 'Explorar o portal' }).click();
  await expect(page.getByRole('heading', { name: 'Um olhar atento a cada passo.' })).toBeVisible();
  await page.getByRole('link', { name: 'Experimentar o portal' }).click();
  await expect(page.getByRole('heading', { name: 'Portal do Professor' })).toBeVisible();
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
