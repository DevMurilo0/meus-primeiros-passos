# Escola Meus Primeiros Passos

Proposta comercial independente: site institucional e Portal do Professor demonstrativo. Não é o site oficial da instituição. React + TypeScript + Vite + BrowserRouter, sem dependência de backend.


**Desenvolvimento do backend:** a demonstração permanece sem backend; o plano real é separado e evolui na branch `backend/mpp`. Leia [arquitetura](docs/BACKEND_ARQUITETURA.md) e [status de implementação](docs/BACKEND_STATUS.md) antes de continuar. Nenhum dado real deve entrar no modo demo.

## Abrir no VS Code com Live Server

1. Atualize o repositório com `git pull origin main`.
2. Abra a pasta do projeto no VS Code.
3. Clique com o botão direito no **index.html da raiz** e escolha **Open with Live Server**.

O `index.html` da raiz já contém a página institucional e aponta diretamente para o CSS e o JavaScript compilados, com nomes versionados em `offline/`. Para visualizar, basta atualizar a branch `main` e abrir esse HTML com **Open with Live Server**. O portal usa rotas com hash (ex.: `index.html#/portal/painel`) e pode ser recarregado em qualquer tela. Para contribuir, execute `npm run build:live` após editar as fontes e inclua `index.html` e `offline/` no mesmo commit. O CI verifica se o build reproduz esses arquivos.

## Desenvolvimento com Vite

Node.js 22.18+ e npm:

```bash
npm install
npm run dev
```

Abra http://localhost:5173. Portal: http://localhost:5173/portal. Selecione um perfil e clique em **Entrar**. Não precisa de .env, Supabase ou conta real.

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:browser
```

Para testes de navegador, instale o Chromium com `npx playwright install chromium` caso ainda não exista. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` permite indicar um navegador existente. `npm run preview` serve o build. Em hospedagem futura, configurar fallback SPA para `index.html` nas rotas do BrowserRouter; não houve deploy.

## O que explorar

- Institucional: hero fotográfico com colagem, tipografia cinética, faixa animada, galeria filtrável com ampliação, momentos da escola, etapas, comunidade, perguntas e contato pelo Instagram.
- Portal: painel com indicadores derivados dos fixtures, turmas e detalhes, pesquisa de alunos e modal individual, quatro períodos, notas editáveis com validação e média, chamada por data, atividades e criação/conclusão local.
- Dados fictícios ficam em memória: salvar preserva durante a navegação; recarregar reinicia. Rascunhos não salvos devem ser salvos antes de trocar os filtros.
- Menu mobile, atalhos, notificações ilustrativas, perfis, estados vazios, feedback e reinício da demonstração.

## Organização

`src/app`: rotas e proteção contra erros de renderização. `src/config`: conteúdo institucional. `src/components`: identidade, arte, movimento e diálogos. `src/features/demo`: fixtures e estado isolado. `src/pages`: apresentação. `src/shared/academic`: tipos e funções puras reaproveitados da base. `src/styles`: tokens e superfícies.

A Escola Peralta foi lida como referência técnica e permaneceu intacta. Foram mantidos React/TypeScript/Vite/BrowserRouter, a separação por módulos e os tipos acadêmicos e funções puras de notas. Os componentes antigos de gestão eram acoplados aos serviços remotos; sua apresentação foi refeita para um provider em memória. Nenhum segredo, imagem, configuração de produção ou histórico Git foi copiado. As dependências foram instaladas novamente.

## Dados, imagens e apresentação

- [Validação de dados e imagens](docs/VALIDACAO_DADOS.md)
- [Integrações pendentes](docs/INTEGRACOES_PENDENTES.md)
- [Direção visual](DESIGN.md)
- [Capturas desktop e mobile](docs/apresentacao/)

Fotografias de publicações públicas da instituição foram incorporadas localmente em WebP; origens, recortes e necessidade de validar as autorizações individuais antes de divulgação pública estão no inventário `public/assets/school/inventory.json`. A marca exibida no cabeçalho, no rodapé, no Portal do Professor e no favicon usa o logotipo fornecido diretamente pelo solicitante; o arquivo transparente otimizado está em `public/assets/brand/logo-mpp.png`. A composição visual do site continua sendo uma proposta independente. A tipografia principal da homepage é Red Hat Display, com Manrope para leitura. Nenhum dado real de aluno ou professor é utilizado no portal.


## Verificação contínua e capturas

O fluxo do GitHub Actions em `.github/workflows/quality.yml` instala dependências, executa checagens e publica um artefato com capturas de desktop/mobile. As [capturas da revisão no Live Server](docs/apresentacao/revisao-live-server/) estão no repositório. As execuções de CI geram suas próprias capturas e relatórios, disponíveis nos artefatos de cada execução. O workflow não faz deploy nem altera sistemas externos.

## Compartilhamento social — WhatsApp, Instagram, Facebook e outras redes

A homepage disponibiliza metadados Open Graph e Twitter Card **estáticos**, escritos no `index.html` (e não após a renderização React). O cartão principal utiliza logo fornecida pelo responsável, cores do site e fotografia real autorizada da escola.

- URL da página: `https://meus-primeiros-passos.vercel.app/`
- Imagem pública: `https://meus-primeiros-passos.vercel.app/og-meus-primeiros-passos-2026.jpg`
- Arquivo: `public/og-meus-primeiros-passos-2026.jpg` (1200 × 630, JPEG otimizado).
- A arte é gerada com `python scripts/generate_social_preview.py` e requer Pillow. Após editar essa arte, gere e versione a imagem e a prévia estática no mesmo commit.
- Para alterar título, descrição ou domínio, sincronizar `index.html` e o teste `tests/browser/social-preview.spec.ts`.
- O campo `robots=noindex,nofollow` continua presente por se tratar de uma demonstração; não confundir com a configuração de compartilhamento.
- O aplicativo de mensagens pode manter em cache uma prévia antiga. Ao trocar a arte no futuro, usar um novo nome de imagem para forçar atualização.

## Portal ampliado e versão portátil

A demonstração permite cadastrar/editar alunos e turmas, ativar/desativar matrículas, arquivar turmas sem apagar registros, vincular professores, consultar calendário e resultados finais e experimentar administração/Master e configurações. Tudo fica em memória e volta aos exemplos ao recarregar ou reiniciar. Perfis demonstrativos não são segurança. Não use dados reais.

A prévia estática funciona com Live Server na raiz do projeto. O workflow regenera e compara `offline/` com os arquivos versionados, além de validar a entrada raiz em um servidor estático sem fallback SPA. A versão de desenvolvimento e hospedagem normal mantém BrowserRouter. Links externos e mapa dependem de internet. A abertura direta por file:// não é o objetivo desta versão.

Também há edição e exclusão de atividades, histórico de frequência individual, simulação de permissão de gestão de alunos por vínculo e registro local das ações da sessão. A transferência de turma muda a turma atual do aluno, e não modela matrículas históricas por período. Autenticação, autorização efetiva, auditoria persistente, recuperação de acesso e dados oficiais seguem pendentes.

## Navegação e desempenho

O cabeçalho exibe os cinco links institucionais e o portal em desktop. Abaixo de 960 px, um diálogo nativo oferece a mesma navegação, com transições CSS e suporte a movimento reduzido. O logotipo usa o PNG original de 130 × 107 px. O portal é carregado sob demanda; animações decorativas fora da tela são pausadas. A auditoria npm é coletada sem aplicar atualizações automáticas.

## Acesso ao portal demonstrativo

Veja [Guia de login](docs/GUIA_LOGIN_DEMO.md). O acesso rápido preenche e-mail e senha de um dos quatro perfis; confirme em Entrar; também há formulário de e-mail e senha pública. Não é autenticação real.
