import { test, expect } from '@playwright/test';

for (const width of [320,390,1366]) {
  test(`portal escolar e acompanhamento familiar em ${width}px`, async ({page}) => {
    await page.setViewportSize({width,height:844});
    await page.goto('/portal-escolar');
    await expect(page.getByRole('heading',{name:'Portal Escolar.'})).toBeVisible();
    await page.getByRole('link',{name:/Portal do Aluno/}).click();
    await expect(page.getByRole('heading',{name:'Olá, família!'})).toBeVisible();
    await expect(page.getByText('Os dados deste aluno são fictícios.')).toBeVisible();
    await page.getByLabel('Período').selectOption('0');
    await expect(page.getByRole('progressbar',{name:'Taxa de frequência'})).toHaveAttribute('value','94');
    const nav = page.getByRole('navigation',{name:'Navegação do aluno'});
    for(const [label,heading] of [['Boletim','Notas do ano letivo'],['Frequência','Frequência por bimestre'],['Atividades','Atividades escolares'],['Comunicados','Comunicados']]) {
      await nav.getByRole('link',{name:label,exact:true}).click();
      await expect(page.getByRole('heading',{name:heading,exact:true}).last()).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
    await page.getByRole('link',{name:'Trocar portal'}).click();
    await page.getByRole('link',{name:/Portal do Professor/}).click();
    await expect(page.getByRole('heading',{name:'Portal do Professor'})).toBeVisible();
  });
}
