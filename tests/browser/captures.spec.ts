import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';

test('capturas da proposta em desktop e mobile', async ({ browser }) => {
  mkdirSync('docs/apresentacao/atualizadas', { recursive: true });
  for (const width of [1440, 390]) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
    await page.goto('http://localhost:5173/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.locator('img').evaluateAll(async els => {
      await Promise.all((els as HTMLImageElement[]).map(async img => { img.loading = 'eager'; await img.decode(); }));
    });
    await page.screenshot({ path: `docs/apresentacao/atualizadas/hero-${width}.png` });
    await page.locator('.site-header').screenshot({ path: `docs/apresentacao/atualizadas/header-${width}.png` });
    await page.screenshot({ path: `docs/apresentacao/atualizadas/home-${width}.png`, fullPage: true });
    if(width===390){
      await page.getByRole('button',{name:'Abrir menu'}).click();
      await expect(page.getByRole('dialog',{name:'Por onde vamos?'})).toBeVisible();
      await page.screenshot({path:'docs/apresentacao/atualizadas/menu-mobile-390.png'});
      await page.keyboard.press('Escape');
    }
    await page.goto('http://localhost:5173/portal/painel');
    await page.getByRole('heading',{name:'Portal do Professor'}).waitFor();
    await page.screenshot({path:`docs/apresentacao/atualizadas/login-${width}.png`,fullPage:true});
    await page.getByRole('button',{name:/Marina Oliveira/}).click(); await page.getByRole("button",{name:"Entrar",exact:true}).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.screenshot({ path: `docs/apresentacao/atualizadas/painel-${width}.png`, fullPage: true });
    await page.clock.setFixedTime(new Date("2026-12-16T12:00:00-03:00"));
    await page.goto('http://localhost:5173/portal/alunos');
    await expect(page.getByRole('heading',{name:'Escolha uma turma'})).toBeVisible();
    await page.screenshot({path:`docs/apresentacao/atualizadas/alunos-turmas-${width}.png`,fullPage:true});
    await page.getByRole("link",{name:/Ver alunos de.*Girassol/}).click();
    await expect(page.locator(".student-directory-table")).toBeVisible();
    await page.screenshot({path:`docs/apresentacao/atualizadas/alunos-lista-${width}.png`,fullPage:true});
    await page.goto('http://localhost:5173/portal/notas');
    await page.getByRole('heading',{name:'Escolha uma turma'}).waitFor();
    await page.screenshot({path:`docs/apresentacao/atualizadas/registros-turmas-${width}.png`,fullPage:true});
    await page.getByRole('link',{name:/Abrir registros de.*Girassol/}).click();await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
    await page.getByRole('button',{name:'Notas',exact:true}).waitFor();
    await page.screenshot({path:`docs/apresentacao/atualizadas/registros-escolha-${width}.png`,fullPage:true});
    await page.getByRole("button",{name:"Notas",exact:true}).click();await expect(page.locator(".record-subject-card")).toHaveCount(7);await page.screenshot({path:`docs/apresentacao/atualizadas/registros-disciplinas-${width}.png`,fullPage:true});await page.getByRole("button",{name:"Língua Portuguesa",exact:true}).click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.screenshot({ path: `docs/apresentacao/atualizadas/notas-${width}.png`, fullPage: true });
    await page.goto("http://localhost:5173/portal/turmas/c1");await page.getByRole("link",{name:"IV Bimestre",exact:true}).click();
    await expect(page.getByRole("link",{name:"Abrir registros",exact:true})).toBeVisible();
    await page.screenshot({path:`docs/apresentacao/atualizadas/turma-registros-${width}.png`,fullPage:true});
    await page.close();
  }
});
