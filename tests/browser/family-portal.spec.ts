import { test, expect } from '@playwright/test';

for (const width of [320,390,1366]) {
  test(`portal escolar e acompanhamento familiar em ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:844});
    await page.goto('/portal-escolar');
    await expect(page.getByRole('heading',{name:'Portal Escolar.'})).toBeVisible();
    expect(await page.locator('.access-brand-medallion').evaluate(el=>Math.abs(el.getBoundingClientRect().left+el.getBoundingClientRect().width/2-innerWidth/2)<3)).toBe(true);
    await page.getByRole('link',{name:/Portal do Aluno/}).click();
    await expect(page.getByRole('heading',{name:'Olá, família!'})).toBeVisible();
    await expect(page.getByText('Os dados deste aluno são fictícios.')).toBeVisible();
    await page.getByLabel('Período').selectOption('0');
    await expect(page.getByRole('progressbar',{name:'Taxa de frequência'})).toHaveAttribute('value','94');
    const nav = page.getByRole('navigation',{name:'Navegação do aluno'});
    for(const [label,heading] of [['Notas','Notas por matéria'],['Faltas','Frequência por bimestre'],['Tarefas','Tarefas escolares'],['Avisos','Avisos da escola']]) {
      await nav.getByRole('link',{name:label,exact:true}).click();
      await expect(page.getByRole('heading',{name:heading,exact:true}).last()).toBeVisible();
      if(label==='Notas'){await page.getByText('Notas do ano letivo',{exact:true}).click();await expect(page.locator('.family-year-list')).toBeVisible();}
      if(label==='Tarefas'){await page.getByRole('button',{name:'Pendentes',exact:true}).click();await expect(page.locator('.family-records article')).toHaveCount(1);}
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await page.getByRole('link',{name:'Trocar portal'}).click();
    await page.getByRole('link',{name:/Portal do Professor/}).click();
    await expect(page.getByRole('heading',{name:'Portal do Professor'})).toBeVisible();
  });
}
