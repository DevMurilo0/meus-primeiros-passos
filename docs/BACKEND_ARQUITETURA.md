# MPP — arquitetura do backend escolar

**Etapa 1 — proposta técnica, 31/12/2026.** Nenhuma tabela, política, usuário real, chave ou configuração remota foi criada nesta etapa. A aplicação permanece demonstrativa. Este documento é a especificação para as próximas etapas, não uma descrição de funcionalidades de produção já disponíveis.

## 1. Base analisada e fronteiras

- Repositório: `DevMurilo0/meus-primeiros-passos`, base `main` no commit `8b52410090bed5b9868bf37b1a99279da69df131` ("Restaura navegação anterior e desativa pendências").
- React 19, TypeScript, Vite, React Router, Vitest e Playwright. Vercel usa rewrite SPA; existe também prévia estática versionada (`index.html` + `offline/`, HashRouter).
- Projeto Supabase exclusivo MPP: ref `rovvkmykqqbihfaimdlf`, região `us-west-2`, PostgreSQL 17, estado `ACTIVE_HEALTHY`, esquema `public` retornou zero tabelas em consulta de leitura. Ref é identificador, não segredo. Nunca utilizar Escola Peralta ou outro projeto. Antes de cada operação remota, conferir ref, organização e ambiente.
- O repositório é público. Não inserir segredos, listas reais de alunos, dados de responsáveis, exportações, prints com dados reais ou backups no Git; fixtures sintéticos são permitidos.

### 1.1 Inventário funcional e destinos de integração

| Fonte existente | Comportamento atual | Destino real |
|---|---|---|
| `src/app/App.tsx`, `src/main.tsx`, `src/pages/Home.tsx`, `src/config/school.ts` | Rotas lazy; institucional e prévia offline; informações públicas | Preservar institucional, rotas e design; adaptar apenas composição do portal real |
| `pages/SchoolPortal.tsx`, `pages/Portal.tsx` | Escolha professor/família, login fictício, shell, rota admin filtrada no cliente | Auth + gate de sessão/perfil ativo; navegação por capacidade |
| `features/demo/accounts.ts`, `context.tsx`, `data.ts` | 4 perfis (3 professoras, direção), 3 turmas, 54 estudantes, 7 componentes, período fictício; estado React, apenas conta em sessionStorage; reset local | Manter adapter demo. Novo adapter Supabase real com consultas mínimas e mutações específicas |
| `ClassList.tsx`, `ClassTermPicker.tsx`, `ManageForms.tsx`, `Students.tsx`, `class-search.ts` | Seleção explícita turma→bimestre; cadastro, filtro, vínculos e permissão simulada de gestão | Turmas/anos/períodos, matrículas históricas, atribuições e capacidade por turma |
| `Records.tsx`, `shared/academic/{types,utils}.ts`, `demo/academic.ts` | Notas por aluno/bimestre/disciplina, duas notas em strings; chamada por aluno/data; rascunho, preenchimento coletivo, desfazer, justificativa | Lançamentos normalizados, transações por lote, sessão de chamada com matrícula, validação e concorrência |
| `ui.tsx` (StudentModal), `Reports.tsx`, `birthdays.ts` | Ficha e responsável em texto, observações/apoio, histórico, boletim, data America/Recife | Cadastros e vínculos de responsáveis; notas pedagógicas privadas; relatórios autorizados e históricos |
| `AcademicOverview.tsx` | Calendário de chamadas e resultados calculados no cliente | Calendário letivo e sessões; agregação por ano/período, com regra oficial versionada |
| `Activities.tsx`, `Dashboard.tsx` | Planejamento detalhado, conclusão/reabertura, indicadores e atalhos | Atividade, registros de planejamento separados de tarefas visíveis à família; indicadores por consultas |
| `Administration.tsx` | Gestão de professores, vínculos, ano/média mínima, histórico ilustrativo | Gestão administrativa via operações autenticadas, configurações por ano, auditoria persistente |
| `pages/FamilyPortal.tsx`, `features/family/data.ts` | Família fictícia fixa, sem login, dados distintos do diário dos professores; notas/faltas/tarefas/avisos | Conta vinculada a aluno(s); leitura de publicações e agregados derivados da mesma fonte acadêmica |
| `features/demo/Work.tsx` | Código de pendências e oito módulos guardado, sem uso no fluxo atual; `/portal/pendencias` redireciona ao painel | **Manter desativado**; não importar nem adicionar rotas/RPCs de pendências. Branch histórica `backup/modulos-e-pendencias` intocada |

As funções puras de formatação, busca, cálculo ilustrativo, seleção e componentes visuais podem ser reutilizadas; o contexto atual, filtros por papel, credenciais públicas e dados em memória **não** oferecem segurança. Notas e frequência atualmente não possuem chave de matrícula/ano robusta para transferências; há atalhos de URL (`aba`, `disciplina`) que pulam o seletor de bimestre e calendário/resultados podem preselecionar uma turma. No fluxo real validar escopo do deep link e exigir escolha explícita turma/bimestre quando ausentes; resultado anual exige turma, mas é a exceção ao bimestre. Ao corrigir fluxos no modo real, não alterar os exemplos aprovados por acidente.

## 2. Decisões de arquitetura e separação

Aplicação de uma única escola; não implementar SaaS multi-escola ou replicar infraestrutura alheia. Usar Supabase Auth + PostgreSQL/Data API e a interface React existente. Não introduzir outro servidor permanente: operações privilegiadas pontuais podem usar Supabase Edge Functions (ou Vercel Functions se houver necessidade justificada); operações acadêmicas transacionais ficam no PostgreSQL. Não realizar chamadas administrativas no cliente.

| Ambiente | Fonte de dados | Regra operacional |
|---|---|---|
| Demonstração, público e Live Server | Fixtures locais do professor e família, sessão em memória | Sempre disponível; sem URL/chave Supabase, sem conta Auth real, sem request ao banco e sem possibilidade de sincronização com produção |
| Desenvolvimento/testes do backend | Stack Supabase local, fixtures exclusivamente sintéticas e usuários de teste locais | Migrations idênticas às de produção; reset permitido somente local. Se precisar de ambiente hospedado de teste, criar projeto separado mediante autorização e avaliar custo |
| Real | Projeto MPP dedicado; dados inicialmente vazios | Login obrigatório, RLS, operações persistentes; sem fixtures, reset ou seleção rápida de contas fictícias |

Separação recomendada: builds/origens distintos para modo demo e real, a partir do mesmo código. Até etapa 7, a URL existente continua demonstrativa. Planejar configuração explícita de build (`VITE_MPP_MODE=demo|real`); na ausência de configuração manter apenas demo, em build real qualquer configuração incompleta deve bloquear entrada e falhar de modo seguro, jamais fazer fallback para dados fictícios. Modo não é parâmetro de URL ou toggle de autorização. No modo real usar apenas `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY`; verificar ref esperado para o ambiente. A Vercel Preview deve usar stack de teste separada (ou só demo), nunca produção. Na ativação, definir com Murilo o domínio/links de acesso real e preservar um endereço estável para a demonstração. Não alterar domínio agora.

O `offline/` é sempre demo: impedir `build:live` com configuração real, não gerar HTML portátil com chaves de produção. A UI deve distinguir os ambientes sem reestilização ampla. Login demonstrativo fica apenas demo; login real não aceita credenciais demo. Manter sessão/cache isolados por origem e usuário. Nunca copiar cadastros/rascunhos demo para produção; seeds locais não incluem pessoas reais.

Fluxo real: React → camada de repositórios tipados → Supabase Data API (JWT individual) → grants + RLS → PostgreSQL. Admin Auth/convites: React → função de servidor → validar JWT e papel ativo em banco → API Auth Admin (segredo apenas servidor) → vínculo explícito. Sem acesso direto a `auth.users` pelo navegador.

## 3. Modelo relacional proposto

Nomes SQL em inglês snake_case; labels em português. Identificadores UUID gerados no banco, datas civis `date` (America/Recife), eventos `timestamptz` UTC. Em tabelas mutáveis, `created_at`, `updated_at`, `created_by`/ `updated_by` derivados do ator no servidor quando aplicável; `version bigint` em recursos concorrentes. Não aceitar papel, autor, estudante, turma ou datas incoerentes só porque o frontend enviou. Índices e FKs compostas exigem UNIQUE nos pares/trios de destino, inclusive terms(id, academic_year_id), class_subjects(id, class_id, academic_year_id), attendance_sessions(id, class_id, academic_year_id) e assignments(id, class_id, academic_year_id). PK/FK explícitas, campos obrigatórios NOT NULL e textos limitados. Evitar JSON genérico para relacionamentos ou notas.

Convenção: `P` = public, expor somente operações necessárias com grants e RLS; `I` = private, schema não exposto, sem acesso direto do browser. FKs e índices também para I. `auth.users` é gerenciado por Supabase Auth; referenciar apenas PK estável e não modificar seu esquema. IDs de cadastros (professor, responsável, aluno) não são IDs da conta: permite matricular aluno sem conta.

### 3.1 Identidade e administração

| Tabela | Campos principais, relações | Chaves/regras |
|---|---|---|
| P `profiles` | `id` → auth.users, display_name | PK = auth uid; edição própria somente de campos permitidos; nunca autoriza papel |
| I `account_roles` | user_id → profiles, role (direction, teacher, guardian, student), active, granted_by, granted_at, revoked_at | UNIQUE(user_id, role); papel ativo revogável no banco; direção não é role Postgres e não recebe service_role |
| P `teachers` | id, user_id opcional → profiles, full_name, status | UNIQUE(user_id); inativo não opera; contato de trabalho privado em `teacher_contacts` (I) se necessário |
| P `students` | id, registration_number, full_name, birth_date, status | UNIQUE(registration_number) institucional quando fornecido; validar nascimento não futuro; sem dados excessivos |
| I `guardians` | id, user_id opcional → profiles, full_name, contact_email, contact_phone, status | UNIQUE(user_id) quando preenchido; dados mínimos; cadastro sem conta possível |
| I `student_guardians` | student_id → students, guardian_id → guardians, relationship, access_status, verified_at/by, revoked_at, effective_from/to | UNIQUE por par; vínculo verificado, vigente e não revogado libera portal; contato por si não autoriza |
| I `student_accounts` | student_id → students, user_id → profiles, active, verified_at/by | PK/UNIQUE em ambos (uma conta individual por aluno); opcional, responsável priorizado |
| I `audit_events` | actor_id, action, entity_type, entity_id, year/class quando aplicável, occurred_at, request_id, versão/mudanças mínimas | Append-only por trigger/serviço; sem senha, token ou texto sensível duplicado; direção lê recorte autorizado via consulta controlada |

Perfil sem papel ativo é negado por padrão. Primeiro usuário da direção será convidado e validado pelo mantenedor autorizado na etapa 3, sem credencial padrão, sem privilégio por domínio de e-mail. Mudanças de papel/vínculo, convite, desativação e recuperação auditadas; impedir remoção do último administrador ativo por operação ordinária.

### 3.2 Estrutura acadêmica

| Tabela P | Campos principais, relações | Chaves/regras |
|---|---|---|
| `academic_years` | id, year, starts_on, ends_on, status (draft/open/closed), timezone | UNIQUE(year); datas consistentes, UTC apenas timestamps; ano encerrado não editável por professor |
| `academic_rules` | id, academic_year_id, version, grading_weights, grade_minimum, attendance_minimum, rounding_policy, status | UNIQUE(year, version); definir campos tipados/pesos e método na etapa 2, não inventar regra oficial; regra aprovada imutável, mudanças versionadas |
| `terms` | id, academic_year_id, number 1–4, starts_on, ends_on, status (draft/open/closed) | UNIQUE(year, number); sem sobreposição dentro do ano; contenção no ano; exigir quatro períodos antes de ativar ano |
| `grade_levels` | id, code, label, education_stage, evaluation_mode (descriptive/numeric), sort_order | code único; Jardim I–III e Fundamental 1º–5º são catálogo inicial sujeito à confirmação |
| `shifts` | id, code, label, active | code único; manhã/tarde previstos |
| `classes` | id, academic_year_id, grade_level_id, shift_id, name, status (active/archived) | UNIQUE(year, nome normalizado); não excluir turma com registros; FK composta (id, year) |
| `subjects` | id, code, label, active | code único; não fixar a lista dos fixtures como currículo oficial |
| `class_subjects` | id, class_id, academic_year_id, subject_id | UNIQUE(class_id, subject_id); FK composta turma/ano; composição do currículo por turma/ano |
| `teacher_class_assignments` | id, teacher_id, class_id, starts_on, ends_on, active, can_manage_students, can_record_attendance, can_edit_notes (default false), all_subjects | histórico por vigência, sem sobreposição do mesmo par; UNIQUE(id, class_id) para escopo |
| `teacher_subject_assignments` | teacher_class_assignment_id, class_subject_id, class_id | PK(par); FKs compostas para assegurar que o componente é da turma vinculada; all_subjects verdadeiro somente se Direção autorizar |
| `enrollments` | id, student_id, class_id, academic_year_id, starts_on, ends_on, status, call_number opcional | FK(composta class/year), UNIQUE(id,class,year); intervalo de matrícula não sobreposto para aluno no ano (intervalo [início,fim), validar em transação/exclusion constraint); transferência encerra matrícula antiga e cria nova sem mover registros; sem renumerar histórico |

Cadastros de pessoas são estáveis e matrículas/vínculos são temporais. Arquivar aluno/turma não apaga boletim nem chamada. Número de chamada, se configurado, único entre matrículas simultâneas da turma. Status, intervalos e calendário efetivo decididos no servidor; histórico continua acessível para direção e para família com vínculo vigente, não automaticamente para professor sem autorização atual.

### 3.3 Notas, frequência e resultado

**Atualização 01/01/2027 (Murilo):** as decisões iniciais registradas em [DECISOES_DIRECAO_0601.md](DECISOES_DIRECAO_0601.md) substituem as ressalvas provisórias abaixo no modo real: média 6; pesos 50/50; recuperação mantém maior nota; média anual simples dos quatro bimestres; aprovação conjunta com frequência 75%; justificada conta como presença sem alterar status/texto; direção fecha, publica e reabre bimestre ocultando notas e resultados anuais dependentes. Valores configuráveis em versões imutáveis; versões por bimestre/chamada e regra anual escolhida explicitamente pela direção. Sem arredondamento oficial ou consolidação ambígua inventados. As demais decisões e gates de produção continuam pendentes.

| Tabela P salvo indicação | Campos principais | Chaves/regras |
|---|---|---|
| `term_grades` | id, enrollment_id, class_id, academic_year_id, term_id, class_subject_id, activity_score, exam_score, version, publication_state/at/by | UNIQUE(enrollment_id, term_id, class_subject_id); FKs compostas matrícula/turma/ano, período/ano, componente/turma/ano; NUMERIC limitado 0..10, null ≠ zero, rejeitar NaN; sem nota numérica para Educação Infantil |
| `annual_subject_results` | id, student_id, academic_year_id, subject_id, approved_rule_id, final_score, outcome, publication_state, version, approved_by/at | UNIQUE(student, year, subject); resultado consolidado somente após verificar todos os bimestres/matrículas e regra aprovada; não é cálculo editável no cliente |
| `attendance_sessions` | id, class_id, academic_year_id, term_id, session_date, status (draft/finalized), version | UNIQUE(class_id, session_date) na modalidade chamada diária existente; FK composta turma/ano e período/ano; data pertence ao período/ano; somente dia autorizado, não futuro, sem sobrescrever chamada anterior |
| `attendance_records` | session_id, enrollment_id, class_id, academic_year_id, status (present/absent/justified), version | PK(session, enrollment); FKs compostas sessão/turma/ano e matrícula/turma/ano; matrícula vigente na data; sem registro não significa falta |
| I `attendance_justifications` | session_id, enrollment_id, reason, recorded_by/at | PK e FK para attendance_records; justificativa só para status justified; ao mudar status, remover/encerrar justificativa ativa na mesma transação com auditoria mínima; não mostrar detalhes sensíveis a terceiros |

A média bimestral do protótipo é a média simples de atividade e avaliação quando ambas existem. As quatro médias completas produzem a média anual ilustrativa. Não oficializar média 6, pesos, arredondamento, recuperação, quantidade de aulas ou critérios de aprovação sem direção: `academic_rules` contém configuração versionada e só permite fechamento/publicação após aprovada. Estado incompleto deve apresentar "—", nunca zero ou reprovação automática. Quando houver transferência intrabimestre, preservar duas origens; resultado consolidado exige regra/validação administrativa, sem somar ou sobrescrever notas automaticamente. Nenhuma nota numérica para Jardim; parecer descritivo será especificado futuramente, não implementado por esta etapa.

Frequência real: chamada diária (proposta inicial conforme tela), lista da data pela matrícula vigente, não por situação atual; manter presença/falta/justificada separadas e computar apenas registros finalizados. A porcentagem de presença registrada tem denominador de chamadas válidas registradas e numerador de presenças; sem chamadas = sem percentual. Regra oficial de horas/aulas e justificativas depende da aprovação da escola; se for chamada por aula, evoluir a chave para aula/slot antes de adoção. Não converter justificativa em presença. Calendário é fonte de datas de bimestres; o demo usa somente data civil/ano; real restringe chamada pela data oficial e bimestre. Dias sem chamada são ausência de dado, não falta. Não publicar notas/frequência rascunho. O painel familiar deve usar esses mesmos registros publicados/finalizados, sem segunda tabela de médias/faltas editável. Caso se adote liberação por período, acrescentar controle de publicação com direção; MVP proposto: lançamento de frequência finalizado fica visível, nota explicitamente publicada após revisão autorizada.

### 3.4 Planejamento, calendário, ficha e família

| Tabela | Campos principais | Chaves/regras |
|---|---|---|
| P `lesson_plans` | id, class_id, academic_year_id, term_id, class_subject_id opcional para infantil, plan_date, title, description, kind, duration_minutes, objectives, materials, procedure, assessment, homework, notes, outcome, status, owner_teacher_id | FKs compostas, data dentro do período, duração positiva; conteúdo interno; nunca expor à família |
| P `assignments` | id, class_id, academic_year_id, term_id, class_subject_id opcional, lesson_plan_id opcional, title, instructions, due_on, publication_state, published_at | tarefa divulgada separada do plano; validar todas as relações e visibilidade |
| P `assignment_statuses` | assignment_id, enrollment_id, class_id, academic_year_id, status (pending/completed), checked_at/by | PK(assignment,enrollment); só matrícula elegível; professor registra status, família apenas consulta (não editar neste MVP) |
| P `calendar_events` | id, academic_year_id, term_id opcional, class_id opcional, starts_on, ends_on, type, title, description, publication_state | datas contidas no ano/período, público escolar ou específica da turma; separar dia letivo/feriado/evento; publicar apenas deliberadamente |
| P `announcements` | id, academic_year_id, class_id opcional, title, body, category, publication_state, published_at | escopo turma ou escola e publicação explícita; sem PII em anúncio geral |
| I `student_notes` | id, student_id, enrollment_id, term_id opcional, author_id, category (observation/support), body, created_at, updated_at, version | notas vinculadas a matrícula e autor; escopo temporal + autorização específica; não expor diretamente a família; histórico conservado |
| I `student_note_publications` (futuro, somente se aprovado) | id, student_note_id, sanitized_text, published_by, published_at, revoked_at | resumo explicitamente revisado para família; não compartilhar nota interna integral; não é requisito para etapa 2 |

Modelar ficha como leitura composta de cadastro, matrícula, contatos autorizados, notas, frequência e observações. Contatos, justificativas e observações podem conter dados sensíveis; minimização, acesso restrito, nenhum armazenamento de laudo/anexo por padrão. Planejamento interno e tarefas publicadas são objetos diferentes, evitando expor campos de apoio pedagógico, notas do professor ou comentários de outros alunos. Calendário de chamadas deriva de attendance_sessions; não cadastrar duplicata manual para cada chamada.

### 3.5 Visão de relacionamentos

```mermaid
erDiagram
  PROFILES ||--o{ ACCOUNT_ROLES : recebe
  PROFILES o|--o| TEACHERS : autentica
  PROFILES o|--o| GUARDIANS : autentica
  PROFILES ||--o| STUDENT_ACCOUNTS : autentica
  STUDENTS ||--o| STUDENT_ACCOUNTS : possui
  STUDENTS ||--o{ STUDENT_GUARDIANS : possui
  GUARDIANS ||--o{ STUDENT_GUARDIANS : vincula
  ACADEMIC_YEARS ||--o{ TERMS : define
  ACADEMIC_YEARS ||--o{ CLASSES : organiza
  ACADEMIC_YEARS ||--o{ ACADEMIC_RULES : versiona
  GRADE_LEVELS ||--o{ CLASSES : etapa
  SHIFTS ||--o{ CLASSES : turno
  TEACHERS ||--o{ TEACHER_CLASS_ASSIGNMENTS : recebe
  CLASSES ||--o{ TEACHER_CLASS_ASSIGNMENTS : autoriza
  TEACHER_CLASS_ASSIGNMENTS ||--o{ TEACHER_SUBJECT_ASSIGNMENTS : restringe
  CLASS_SUBJECTS ||--o{ TEACHER_SUBJECT_ASSIGNMENTS : componente
  CLASSES ||--o{ CLASS_SUBJECTS : oferece
  SUBJECTS ||--o{ CLASS_SUBJECTS : compoe
  STUDENTS ||--o{ ENROLLMENTS : historico
  CLASSES ||--o{ ENROLLMENTS : recebe
  ENROLLMENTS ||--o{ TERM_GRADES : nota
  TERMS ||--o{ TERM_GRADES : periodo
  CLASS_SUBJECTS ||--o{ TERM_GRADES : materia
  STUDENTS ||--o{ ANNUAL_SUBJECT_RESULTS : resultado
  SUBJECTS ||--o{ ANNUAL_SUBJECT_RESULTS : materia
  ACADEMIC_YEARS ||--o{ ANNUAL_SUBJECT_RESULTS : ano
  CLASSES ||--o{ ATTENDANCE_SESSIONS : chamada
  TERMS ||--o{ ATTENDANCE_SESSIONS : periodo
  ATTENDANCE_SESSIONS ||--o{ ATTENDANCE_RECORDS : itens
  ENROLLMENTS ||--o{ ATTENDANCE_RECORDS : aluno
  ATTENDANCE_RECORDS ||--o| ATTENDANCE_JUSTIFICATIONS : motivo
  ENROLLMENTS ||--o{ STUDENT_NOTES : ficha
  CLASSES ||--o{ LESSON_PLANS : planeja
  LESSON_PLANS o|--o{ ASSIGNMENTS : origina
  CLASSES ||--o{ ASSIGNMENTS : divulga
  ASSIGNMENTS ||--o{ ASSIGNMENT_STATUSES : acompanha
  ENROLLMENTS ||--o{ ASSIGNMENT_STATUSES : aluno
  ACADEMIC_YEARS ||--o{ CALENDAR_EVENTS : calendario
  ACADEMIC_YEARS ||--o{ ANNOUNCEMENTS : avisos
```

Cardinalidades resumidas. Chaves compostas e restrições descritas acima prevalecem sobre o diagrama.

### 3.6 Integridade e índices

- FK composta + UNIQUE correspondente em tabelas pai para impedir dados entre turmas, disciplinas e anos diferentes. Checagens intertabelas/intervalos por trigger/constraint ou RPC transacional, não por CHECK que consulte outras tabelas.
- Em registros acadêmicos usar ON DELETE RESTRICT/NO ACTION, arquivamento e encerramento lógico; CASCADE apenas para dependências técnicas não históricas devidamente avaliadas. Exclusão/anônimização de dados pessoais segue procedimento aprovado e auditado. Não apagar histórico ao excluir usuário Auth; desvincular com procedimento apropriado, conservar atores como identificadores históricos minimizados quando necessário.
- Datas de período, vínculo e matrícula: usar exclusão de intervalos (`daterange` com limites consistentes e `btree_gist`, conferir extensão no projeto) ou validação transacional com lock adequado; não confiar em SELECT seguido de INSERT concorrente. Validar início/fim do período dentro de academic_years e mudança de calendário contra registros existentes.
- Índices B-tree nas FKs das tabelas filhas que ainda não sejam cobertas pelo prefixo de PK/UNIQUE. Priorizar:
  - account_roles(user_id, role) e vínculo ativo; teachers(user_id), guardians(user_id), student_accounts(user_id), student_guardians(guardian_id, student_id) e inverso;
  - classes(academic_year_id, shift_id, grade_level_id); terms(academic_year_id, number); teacher_class_assignments(teacher_id,class_id), (class_id,teacher_id); teacher_subject_assignments(class_subject_id,teacher_class_assignment_id);
  - enrollments(student_id, academic_year_id, starts_on), (class_id, starts_on, ends_on); class_subjects(class_id,subject_id), FKs compostas;
  - term_grades(class_id,term_id,class_subject_id), (enrollment_id,term_id); annual_subject_results(student_id,academic_year_id);
  - attendance_sessions(class_id,session_date), (term_id,session_date); attendance_records(enrollment_id,session_id);
  - lesson_plans(class_id,term_id,plan_date), assignments(class_id,term_id,due_on), assignment_statuses(enrollment_id,assignment_id);
  - calendar_events(academic_year_id,starts_on), announcements(class_id,published_at), student_notes(enrollment_id,created_at), audit_events(entity_type,entity_id,occurred_at), audit_events(actor_id,occurred_at).
- Índices parciais onde houver consultas frequentes por registros ativos/publicados e volume justificar; não duplicar UNIQUE. Paginar listagens, selecionar colunas necessárias, medir EXPLAIN e advisors com volume sintético. Pesquisa inicialmente por texto normalizado; adicionar trigram somente se medida justificar. Usar atualizações pequenas, sem sincronizar mapas completos de toda escola para professor.

## 4. Auth e autorização

### 4.1 Ciclo de conta

1. Direção pré-cadastra professor/responsável/aluno e verifica vínculo (responsável pode ter vários filhos, aluno pode ter vários responsáveis). Conta de aluno opcional conforme faixa etária e regras da escola.
2. Convite por e-mail via servidor com segredo protegido; verificar sessão do solicitante, papel ativo da direção e permissões no banco. Criar conta Auth sem papel automático; registrar papel/vínculo somente depois da verificação. Falhas entre Auth e banco ficam sem acesso, precisam de reconciliação idempotente e auditoria.
3. Login e recuperação via Supabase Auth (e-mail/senha individual, convite/link de recuperação); desabilitar cadastro público e anonymous sign-in no projeto real, configurar URLs exatas e e-mail de entrega/SMTP adequado. Não reutilizar senha institucional. A identidade de direção inicial é decisão da escola; não é a conta do Dashboard necessariamente.
4. Auth session + perfil e papel ativo; se conta possui mais de um papel, escolha apenas entre os autorizados. Navegação por papel nunca substitui RLS. Sessão expirada/revogação, falha de rede e falta de vínculo têm estados distintos. Desativação corta autorização consultando vínculo/papel ativo no banco a cada operação; revogar sessões e não depender só do JWT. MFA para administração/direção antes de dados reais (configurar e testar; operações privilegiadas exigir AAL adequado). Proteção anti-abuso/rate limiting de convites e login, logs sem credenciais.

### 4.2 Matriz de autorização proposta (row + column)

Todos os acessos reais exigem usuário autenticado ativo com papel e vínculo válidos. Sem papel ou vínculo, zero acesso a dados escolares. Anon não recebe grants em tabelas escolares; o site público usa conteúdo independente. Escopo temporal para professores: atribuição vigente hoje e registros dentro do intervalo autorizado; históricos fora dele exigem revisão da direção. Aluno/família: vínculo **atual, verificado, ativo** ao aluno, com leitura dos dados publicados desse aluno (inclusive anos anteriores se autorizado pela política da escola).

| Recurso | Direção | Professor ativo | Aluno/responsável |
|---|---|---|---|
| Perfis | consulta mínima; convite/roles via servidor | próprio e nomes mínimos de colegas da turma quando preciso | próprio |
| Papéis e vínculos | criar, revogar, editar via operações controladas | somente seus vínculos/capacidades, sem autoatribuição | somente seus alunos vinculados e estado de acesso |
| Turmas/ano/bimestre/disciplina | gestão e fechar/reabrir auditado | ler turmas atribuídas, seus componentes e calendário | ler metadados necessários às próprias matrículas |
| Matrículas e cadastro | criar/transferir/arquivar | ler da turma autorizada; editar campos mínimos/cadastrar somente com can_manage_students; transferir somente via direção (proposta de segurança) | consultar identificação mínima dos próprios alunos, sem editar |
| Contatos e ficha | ver quando necessário | contato mínimo se necessário e autorizado; observação interna apenas no escopo da turma e capacidade concedida | sem contatos de outros; ficha interna não disponível |
| Notas | ler/escrever/revisar/publicar conforme regra | ler/escrever dos próprios vínculos e disciplinas em período aberto; não definir regra, publicar ou fechar sem autorização | somente notas publicadas do aluno vinculado |
| Frequência | ler/corrigir/reabrir e auditar | ler/escrever da turma autorizada, se can_record_attendance, dia e período elegíveis | somente registros finalizados do próprio aluno; sem texto interno de justificativa |
| Resultado final | aprovar/publicar/reabrir com auditoria | consulta de registros autorizados; sem alteração de consolidação | somente resultado publicado do próprio aluno |
| Planejamento interno | gestão | gerir próprios planos nas turmas/matérias autorizadas, ler planos da turma se autorizado | nenhuma leitura |
| Tarefas, calendário, avisos | gestão/publicação | tarefas e estados na turma/disciplinas, calendário/avisos aplicáveis; publicar tarefa só conforme capacidade; avisos gerais direção | leitura de dados publicados/escopo da matrícula; tarefa status do aluno, não dos colegas |
| Auditoria | recorte de gestão autorizado, sem segredos; nunca editar | sem acesso geral | nenhum |

Operações de escrita críticas ficam atrás de RPCs/autorização transacional e/ou função de servidor, não `grant all`. Implementar capabilities adicionais (ex.: can_publish_grades, can_publish_assignments) de forma explícita se escola confirmar delegação; default false. Matriz é alvo, ainda não validada por direção.

### 4.3 Estratégia RLS, grants e fronteira de dados

- RLS habilitada em toda tabela public e nas privadas como defesa adicional. Remover grants automáticos e conceder apenas SELECT e mutações indispensáveis a `authenticated` por recurso; sem grants escolares a anon. Supabase mudou exposição automática de novas tabelas; declarar grants e RLS na mesma migration. Tabelas privadas não aparecem em Data API, sem grants às roles do navegador.
- Helpers em schema private: `is_active_role(role)`, `can_read_enrollment(enrollment_id)`, `can_manage_enrollment(enrollment_id)`, `can_record_grade(enrollment_id, term_id, class_subject_id)`, `can_record_attendance(class_id,date)`, `is_linked_student(student_id)`. Resolver relações via SQL e auth.uid(), sem aceitar user id como identidade solicitante. Uma condição ampla de SELECT nunca pode ser reutilizada para UPDATE. Usar `TO authenticated`, `USING` para linhas existentes e `WITH CHECK` para novas/alteradas, além de SELECT para UPDATE. Usar grants por coluna ou RPC quando necessário; impedir mudanças diretas de chaves de escopo, papel, publicação, autor e versão.
- Regra de leitura por tabela: direção ativa OU vínculo de professor vigente no escopo (matrícula/turma/disciplina) OU, apenas em tabelas de família autorizadas, vínculo verificado + publicação. Sem regra que permita todo usuário autenticado. Não usar `raw_user_meta_data`, flags do frontend, e-mail ou parâmetro de URL como autorização.
- Informações privadas (contato, texto de justificativa, observações, papéis) não são colunas das tabelas que famílias leem. RLS limita linhas, não colunas; para leituras parciais usar funções de retorno explícito com autorização ou views `security_invoker=true` sobre fontes que o chamador já pode ler. Não conceder acesso a fonte privada só para viabilizar view. Helpers privilegiados somente se necessário para evitar recursão/lookup em schema privado, `SECURITY DEFINER` com search_path vazio, qualificação completa, auth.uid() verificado, retorno mínimo, owner com menor privilégio viável, revoke EXECUTE de PUBLIC/anon e grant pontual a roles necessárias; não expor helper via PostgREST. RPC de escrita por padrão security invoker; caso precise definer, revisar cada checagem e grant EXECUTE restrito.
- Para relatórios derivar de RLS e projeções com filtros explícitos; views comuns podem operar como proprietário e burlar RLS. Testar REST e RPC diretamente com JWT de cada papel, sem validar segurança apenas com usuário postgres/admin. Revogar acesso por papel/vínculo desativado mesmo antes de JWT expirar; cache de usuário anterior deve ser limpo ao sair/trocar usuário.
- Bloquear cadastro de Auth público/anônimo; publicar só chave publishable. Segredo e service_role ignoram RLS e ficam exclusivamente em execução server-side autorizada. Não versionar `.env`, tokens, senha institucional ou arquivos de serviço. Separar projects por ambiente, não confiar em campo demo num banco compartilhado.

## 5. Contratos e integração por módulos

Proposta de caminhos novos (criar nas etapas seguintes): `src/lib/supabase/client.ts`, `src/features/auth/`, `src/features/academic/repository.ts`, `src/features/academic/adapters/{demo,supabase}.ts`, `src/features/academic/queries/`, `src/types/database.generated.ts`. Preservar estilos e componentes; extrair código visual independente de `useDemo` gradualmente, não trocar o provider inteiro por um JSON global. Modo real não importa fixtures para fazer fallback, e demo não cria cliente Supabase.

| Operações que devem existir | Limite/requisito |
|---|---|
| listMyClasses(year), listTerms(year), listClassSubjects(class,term), listRoster(class,date), getStudentRecord(enrollment,term) | escopos verificados no banco; não auto-selecionar turma; validar term/class até em links diretos |
| saveGradeBatch(class,term,subject,changes,expectedVersions) | validar toda lista (incluindo valores/duplicatas/autorizações), transação all-or-nothing, notificação apenas após confirmação; null significa incompleto |
| getAttendance(class,date), saveAttendance(class,date,records,expectedVersion) | selecionar turma/bimestre/data, preservar faltas/justificativas no preenchimento de pendentes, undo de rascunho local, validar roster histórico completo, lock por turma/data, persistir sessão+itens+justificativas atomicamente |
| transferEnrollment(student,from,to,effectiveDate), updateTeacherAssignment(...), inviteUser(...) | direção, vigência e FK verificadas, auditoria; transferência nunca move registros antigos |
| listPlans, savePlan, completePlan, publishAssignment, setAssignmentStatus | escopo por turma, matéria, autor; divulgação separada do planejamento interno |
| getReport(student,year), getFamilyStudents(), getFamilySummary(student,term), listFamilyAssignments, listFamilyAnnouncements | origem comum (registros acadêmicos); publicar somente dados autorizados e sem notas de outros alunos; calcular sem duplicar fonte |
| publishGrades/approveAnnualResult/closeTerm/reopenTerm | direção ou delegação explícita, versão, regra aprovada e auditoria; não retornar sucesso parcial |

As mutações recebem somente mudanças específicas, com version/updated_at checado para detectar concorrência (preferir inteiro version; incremento no servidor); erro de conflito pede atualização consciente e preserva rascunho. IDs de tentativa de lote para idempotência/retry, resposta retorna versão efetivamente salva. Proteger atomicidade com constraints e lock/transaction. "Desfazer" atualmente reverte última edição local antes de salvar: preservar isso; correção após salvar é nova mutação auditada, não apagar silenciosamente histórico. Estados: carregando, vazio, acesso negado, erro de rede, rascunho, salvando, salvo e conflito. Evitar localStorage para dados acadêmicos/PII, cache de consultas escopado por sessão/turma/ano/term, limpar no logout. Não criar filas offline de dados reais nesta fase.

Portal família: manter quatro ações simples (Notas/Faltas/Tarefas/Avisos), termos consistentes com calendário, seleção de filho se mais de um, mostrar sem notas/sem registros claramente, acesso a anos autorizados, login/recuperação acessíveis; sem fluxo de administração para responsáveis. Se houver uma família sem vínculo, não carregar outro aluno nem demo. Bimestre explicitamente selecionado no fluxo acadêmico de professor; resultado anual independente.

## 6. Segurança operacional e privacidade

- Crianças: limitar dados coletados ao necessário, proteger contato e ficha pedagógica; direção deve aprovar finalidades, responsáveis autorizados, acesso, base/avisos de privacidade, consentimento quando aplicável, período de retenção, correção, exclusão e procedimento de incidentes antes de inserir dados reais. Este plano não afirma conformidade jurídica nem define base legal ou prazos.
- Verificar região de hospedagem (`us-west-2`) e requisitos contratuais/transferência de dados com a escola; eventual mudança depende de decisão da direção e planejamento de migração. Não criar projeto adicional ou aumentar plano nesta etapa.
- Backups adequados ao plano, restaurar em ambiente isolado (nunca sobrescrever produção para testar), plano de recuperação, logs sem PII/segredos, monitoramento de erros, proteção de contas administrativas com MFA/segredos rotativos. Definir backups e retenção antes de ativar dados reais, não presumir recursos pagos disponíveis.
- Verificar cabeçalhos/caching: portal real não indexável, cache de resposta privada desativado, sem dados privados no HTML prerenderizado, logs ou analytics; HTTPS, CSP limitada às origens necessárias, proteção XSS, foco/teclado/responsividade. Não publicar boletim ou ficha por link aberto; exportação/impressão somente por sessão e escopo, sem links públicos.
- Contas pessoais/da plataforma não são contas escolares. A credencial institucional não deve ser compartilhada entre Outlook, Supabase e outros serviços (trocar se já reutilizada; MFA). Não registrar segredos em documentação.

## 7. Execução em etapas e critérios de aceitação

| Etapa | Entrega e ponto de parada |
|---|---|
| 1. Análise e arquitetura | Este documento e BACKEND_STATUS.md; inventário, ambiente confirmado, regras e base de testes; sem schema remoto |
| 2. Migrations/modelo | Supabase CLI local versionada, `supabase init`, migration new via CLI, tabelas/constraints/índices, grants mínimos (negado por padrão) e RLS habilitada desde criação; seeds sintéticos exclusivamente locais, regenerar tipos. Testar reset local, migrations e constraints; revisar schema/advisors. Nenhum acesso público ou real até etapa 3 validada |
| 3. Auth/RLS | Login/convite/revogação, papel/vínculo, MFA para direção, RLS positiva/negativa, limitar campos e RPC; testar via sessões reais, não service key |
| 4. Gestão e cadastro | Direção, professores, turmas, calendário de períodos, alunos, responsáveis e matrículas; transferências e autorização; sem alterações de design além de estados |
| 5. Registros | Notas, chamadas, justificativas, resultados, ficha, planejamento/calendário; testes de consistência, lote, concorrência e histórico |
| 6. Família | Auth familiar, vínculo de um/múltiplos filhos, notas/faltas/tarefas/avisos publicados; teste de isolamento e equivalência com diário |
| 7. Validação/publicação | Aprovação de regras institucionais/privacidade, backups, teste end-to-end e segurança; Vercel Preview/teste sem produção, ambiente real separado de demo; só depois aprovação para integrar à main e publicar |

Etapa 2: usar a CLI instalada e verificar `--help` (v3 mudou seleção de remoto); confirmar projeto local em comandos e criar migrations sequenciais com a ferramenta. Ordem: identidade/catálogos, estrutura acadêmica/vínculos, lançamentos/chamada, planejamento/ficha/avisos, índices e funções auxiliares. Cada migration versionada e reproduzível; escrever SQL em repositório, testar reset **local**, não aplicar mudanças soltas no banco real sem registrar migration. Apenas após testes e revisão, aplicar no projeto MPP confirmado com autorização de etapa correspondente; jamais executar reset remoto, seed de demo em produção ou operação Peralta. Em cada etapa atualizar BACKEND_STATUS.md (commit-base, arquivos, estado, testes, pendências, próxima instrução).

### Checklist obrigatório de teste para produção

- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, Playwright com login de cada papel, fluxos existentes e viewport mobile/desktop; prévia Live Server continua demo (`npm run build:live` + `npm run test:live` quando fontes/offline mudarem). Corrigir testes obsoletos para fluxo aprovado, não restaurar pendências.
- pgTAP local: usuário sem sessão/papel, professor A vs turma B, professor desvinculado, docente sem disciplina/capacidade, responsável A vs filho B, responsável revogado, aluno só próprio cadastro; negar elevação de papel via metadata, coluna ou ID forjado. Família não lê rascunhos nem justificativas privadas/notas internas; direção não usa service key do navegador. Validar select/insert/update/delete/RPC e casos com usuário multi-papel. Testar desativação antes de expiração JWT.
- Constraints: nota fora 0..10/NaN, nota infantil, turma/term/ano/disciplina divergentes, duplicatas, datas fora de calendário, matrícula/vínculo sobrepostos, transferência sem corromper histórico, publicação/fechamento sem regra, lote incompleto/concorrente e idempotência.
- Registro: preencher apenas pendentes como presentes, manter faltas e justificativas, undo local, chamada incompleta rejeitada sem gravação parcial, nova sessão não duplica, consulta por data e período, médias nulas quando incompletas.
- Família: atualizar registro real publicado pelo professor/direção e verificar a mesma origem no portal, nenhum registro de colegas, múltiplos filhos, sem vínculo, vazio e logout; demonstrativo permanece independente, reset não atinge rede; E2E interceptar/rejeitar qualquer request ao projeto real em build demo e examinar bundle offline.
- Revisar Supabase security/performance advisors; conferir RLS/grants em catálogo e testes por JWT; checar que nenhuma credencial privilegiada ou dados pessoais aparecem no bundle, arquivos Git, logs, CI e ambientes Preview.
- Só autorizar produção quando testes positivos/negativos e restauração do backup de teste passarem. A direção valida fluxo e regras antes de receber dados reais.

## 8. Questões para validar com a direção (não bloqueiam estrutura base)

1. Nomes oficiais das etapas/turmas, disciplinas por série, anos e datas dos quatro períodos, calendário de dias letivos, turnos.
2. Regra de notas (duas ou mais avaliações, pesos, arredondamento, recuperação, média mínima, publicação, transferência), frequência por dia/aula, justificativa e correção/fechamento.
3. Quem cadastra e transfere alunos, quem publica notas e tarefas, quem consulta ficha e contato, permissões por professor/disciplina, registros históricos, gestão administrativa.
4. Identificação de matrícula e verificação de responsáveis, contas próprias de alunos quando adequadas, responsáveis com múltiplos alunos, revogação, cadastro de direção inicial e entrega de convites.
5. Avisos, tarefas e calendário a publicar para famílias, critérios de privacidade da ficha pedagógica, política de dados/retenção, região, backups e períodos de suporte. A avaliação descritiva infantil e os módulos adiados continuam fora das funcionalidades implementadas até autorização.

## 9. Referências técnicas consultadas em 31/12/2026

- [Supabase: Securing your API](https://supabase.com/docs/guides/api/securing-your-api) — grants e RLS independentes; mesmo ciclo de migration.
- [RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) — políticas com auth.uid, segurança de views e otimização.
- [Auth](https://supabase.com/docs/guides/auth), [Users](https://supabase.com/docs/guides/auth/users), [React](https://supabase.com/docs/guides/getting-started/tutorials/with-react) — contas e client React; revisão de convite/admin e MFA ainda necessária antes da implementação.
- [Local workflows](https://supabase.com/docs/guides/local-development/cli-workflows), [Managing environments](https://supabase.com/docs/guides/deployment/managing-environments) — migrations, seeds e ambientes.
- [Testing RLS with pgTAP](https://supabase.com/docs/guides/database/postgres/testing-row-level-security) — casos positivos e negativos em banco local.
- [Changelog: exposição explícita da Data API](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically), [CLI v3](https://supabase.com/changelog/supabase-cli-v3), [atualização PostgreSQL 17.11](https://supabase.com/changelog/postgres-15-19-17-11-breaking-changes) — grants explícitos e confirmar versão/comandos; sem dependência das extensões afetadas nesta fase.
