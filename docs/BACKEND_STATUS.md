# MPP — diário de implementação do backend

**Última atualização: 31/12/2026 — etapa 1 concluída (planejamento).** Este é o primeiro arquivo que outro agente deve ler, junto com AGENTS.md. Especificação detalhada: [BACKEND_ARQUITETURA.md](BACKEND_ARQUITETURA.md).

## Ponto de partida

- Repo `DevMurilo0/meus-primeiros-passos`, branch de trabalho `backend/mpp` a partir da main `8b52410090bed5b9868bf37b1a99279da69df131`.
- Supabase exclusivo da MPP `rovvkmykqqbihfaimdlf` confirmado ativo (PostgreSQL 17, região us-west-2), sem tabelas em public na leitura de 31/12/2026. Não confundir com Escola Peralta. Não guardar chaves/credenciais aqui.
- Site institucional e demonstração: `https://escolampp-phi.vercel.app/`. Vercel deploy/preview não alterados por este trabalho; main intocada. Trabalhar na branch de backend até aprovação final.
- Demo preservado: quatro contas fictícias no professor; 3 turmas, 54 alunos, 7 disciplinas; família aberta e fictícia distinta; memória React e sessão da conta em sessionStorage. Nenhum fixture tem permissão sobre Supabase real.
- Seleção turma/bimestre e tela anterior aprovada; manter central de pendências e nova grade de oito módulos desativadas; código guardado em Work.tsx e branch histórica backup/modulos-e-pendencias.
- Repositório público. Não pôr documentos, contatos, dados reais de alunos, chaves privadas, senha ou outros segredos em código, SQL de seed ou Git.

## Andamento

| Etapa | Estado | Entrega |
|---|---|---|
| 1. Análise e arquitetura | Concluída | Inventário do código, fronteiras demo/real, modelo relacional, integridade/índices, proposta Auth/RLS, integração progressiva, teste e decisões da escola |
| 2. Migrations e relacionamentos | Próxima | Schema versionado, testes locais, RLS/grants restritos já na criação |
| 3. Autenticação e permissões | Pendente | Supabase Auth real, convites e políticas por papel/vínculo, testes negativos |
| 4. Administração e cadastros | Pendente | Direção, professor, aluno, vínculos, matrículas, turmas, períodos |
| 5. Notas, chamada e planejamento | Pendente | Persistência, ficha, resultados, calendário, validação e concorrência |
| 6. Família | Pendente | Login, aluno(s) vinculado(s), acesso somente a dados publicados do diário real |
| 7. Validação e entrega | Pendente | Segurança, privacidade, backup, aprovação, publicação e demo preservado |

### O que foi feito na etapa 1

- Leitura da árvore exata da main pelo GitHub; comparação por SHA Git dos arquivos de código locais e obtenção dos arquivos divergentes. Revisão de rotas, estado, tipos, fixtures, gestão, registros, família, configuração Vite/Vercel, testes e documentação. A pasta local de revisão não é clone Git; as fontes relevantes foram conferidas contra o commit remoto. Sem editar fontes, CSS ou bundles.
- Consulta somente leitura ao Supabase da MPP (list_projects/list_tables); não foram executados SQL, migrations, seeds, criação de contas, alteração de Auth, configuração de Vercel ou deploy.
- Leitura de documentação e changelog oficiais Supabase sobre Data API, Auth, React, RLS, ambientes e pgTAP. Arquitetura planejada sem depender de regra acadêmica ainda não validada pela escola.
- Proposta conservadora: demonstração local sem cliente Supabase, stack local de teste e build real em origem/ambiente separado; usuário sem papel/vínculo ativo não acessa dados reais; matrículas históricas; planejamento interno separado de tarefas divulgadas; notas publicadas e presença finalizada vindas da mesma origem do diário. São decisões propostas, não implementadas.

### Validação da base (antes de mudanças de código)

Na cópia local das fontes de main indicada acima, com dependências disponíveis e Node v24.24.0:

| Comando | Resultado |
|---|---|
| npm run typecheck | OK |
| npm run lint | OK |
| npm test | OK — 18 testes, 2 arquivos |
| npm run build | OK — aviso existente de configuração futura do Vite/import sem extensão |
| Playwright (demo, login, family-portal, records-picker) | Inconclusivo por ambiente: Vite falhou ao enumerar interfaces de rede; nova tentativa somente local com bind 127.0.0.1 iniciou servidor, mas o Chromium instalado era apenas wrapper sem binário. 24 casos interrompidos no launch; nenhum resultado funcional. Não foram alterados testes ou configuração do GitHub |

Achado por inspeção: `tests/browser/class-term-flow.spec.ts` ainda espera .work-grid e central de pendências (funcionalidades removidas a pedido de Murilo). Não reintroduzir para passar testes. Atualizar asserções quando tratar os testes do fluxo atual, preservando seleção obrigatória de turma/bimestre, ficha e redirecionamento das pendências. Também há bypass de bimestre em atalhos de Records.tsx e preseleção em AcademicOverview.tsx; documentado para validação futura do fluxo real.

### Arquivos alterados nesta etapa (somente documentação)

- `docs/BACKEND_ARQUITETURA.md` (novo): especificação completa.
- `docs/BACKEND_STATUS.md` (novo): diário, checagens e ponto de retomada.
- `AGENTS.md`: distinguir demo e backend autorizado por etapas; branch e restrição de operações.
- `PRODUCT.md`: atualizar autorização de backend, sem afirmar que o modo real está disponível.
- `README.md`: links para arquitetura e status.
- `docs/INTEGRACOES_PENDENTES.md`: esclarecer caráter histórico da documentação anterior.

### Próxima tarefa (etapa 2)

1. Continuar **na branch backend/mpp**, ler AGENTS.md e arquitetura §§2–4,7. Confirmar projeto MPP e ambiente local; se conexão indisponível, preparar tudo local, sem atingir outros projetos.
2. Conferir Supabase CLI / Docker disponíveis e versão (`--help`); inicializar stack local. Não criar projeto hospedado adicional sem autorização. Se não houver Docker/CLI adequados, elaborar migrations no fluxo suportado e documentar limitação; não reportar testes SQL não executados.
3. Implementar migrations na ordem identidade/catálogos → períodos/turmas/vínculos/matrículas → notas/chamada → planejamento/ficha/avisos. Usar FKs compostas, restrições temporais, índices, grants mínimos e RLS desde a criação (sem policies amplas; negar por padrão até etapa 3). Campos/DDL finais ajustáveis mediante justificativa no status. Regras acadêmicas pendentes ficam desabilitadas, não inventar aprovação oficial.
4. Criar testes SQL locais de integridade e seeds sintéticos isolados (nunca banco real); gerar tipos TypeScript. Verificar migrations e advisors. Preparar RLS para próxima etapa. Sem dados reais, sem merge/deploy de produção. Não aplicar schema remoto até haver validação local e autorização de execução na etapa correspondente.
5. Registrar os arquivos, decisões, comandos executados, resultados e eventuais bloqueios neste diário. Se surgir uma dúvida de regra escolar, prosseguir com estrutura que não presuma a resposta.

### Decisões que dependem da direção

Matriz curricular, avaliações e pesos, datas oficiais de períodos, frequência diária/aulas, justificativas/recuperação, transferência, política de publicação, poderes administrativos/delegação, verificação de responsáveis e contas dos alunos, privacidade/retenção/backup e região. Confirmar também a origem real e endereço estável da demonstração antes da publicação. Não reutilizar credenciais institucionais. Avaliação descritiva infantil e central de pendências/oito módulos continuam adiados.
