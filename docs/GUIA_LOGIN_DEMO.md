# Guia de acesso demonstrativo

Selecione um perfil para preencher o e-mail e a senha automaticamente; depois clique em Entrar. Também é possível preencher manualmente com a senha pública `senha123`.

| Perfil | E-mail | Escopo inicial |
|---|---|---|
| Marina Oliveira | marina@email.exemplo | Girassol (1º ano) |
| Camila Santos | camila@email.exemplo | Semente (2º ano) |
| Beatriz Lima | beatriz@email.exemplo | Horizonte (3º ano; registros iniciais somente do 1º bimestre) |
| Eridiana Maria da Silva (referência para direção, cargo a confirmar) | direcao@email.exemplo | Todas as turmas e administração |

A direção tem acesso aos cadastros e vínculos, e as professoras veem as turmas vinculadas. O perfil ativo é mantido em sessionStorage durante a aba; sair limpa a seleção. As alterações acadêmicas continuam em memória, reiniciadas ao recarregar. Não existem contas reais, autenticação de servidor ou autorização segura: os dados e credenciais são públicos e fictícios. Os e-mails das contas de teste são fixos, separados dos cadastros editáveis. O nome da referência de direção foi associado por registro de sócia-administradora no mesmo endereço da escola; a função pedagógica não foi confirmada. Não usar dados de estudantes reais.

Conteúdos e atividades funciona como planejamento de aulas: descreva objetivo, materiais e conteúdo por turma, componente, data e bimestre; filtre e pesquise as tarefas, acompanhe o total, o que falta realizar e o que foi concluído. É possível concluir/reabrir diretamente na lista. Não substitui notas e frequência, nem gera notas automaticamente. Os dados iniciais de Beatriz têm notas do 1º bimestre, e os demais períodos ficam em branco; resultados finais permanecem pendentes até preencher os períodos restantes. A data de referência dessa professora é 27/03/2026. Os outros perfis mantêm o cenário de outubro.

A página Minhas turmas permite buscar por nome, etapa, ano, turno ou professora vinculada, além de filtrar por turno, ano letivo e situação. Dentro da turma, há pesquisa por nome de aluno. No painel, a média é consultada por turma e bimestre, considerando somente alunos ativos com atividade e avaliação preenchidas; não mistura turmas e não interpreta notas ausentes como zero.

A busca por aluno também está disponível nas notas, frequência e resultados finais; filtros não descartam rascunhos nem alteram o escopo de salvamento. A ação Todos presentes continua abrangendo a turma inteira. Na administração, há busca de professores por nome/e-mail, situação e histórico de ações.

Na área Alunos, a tela inicial permite escolher uma turma ou ver todos os alunos. A consulta mantém pesquisa, matrícula e filtros de aniversários (hoje/neste mês). Datas de nascimento e idade em anos completos aparecem na lista e no perfil. O aniversário é calculado pelo dia civil de Recife, independente das datas acadêmicas simuladas, com destaque no painel e notificações. A data de nascimento fictícia de Alice Almeida é 16/12/2019 para facilitar o teste. Não são enviados avisos externos.

Em Minhas turmas, o atalho Ver todos os meus alunos abre diretamente a lista pesquisável de todas as turmas vinculadas ao perfil, com retorno para Minhas turmas. A busca de turmas e a busca individual dentro da turma continuam disponíveis.

Filtros de turno e série estão disponíveis na lista de turmas, escolha de turma em Alunos e consulta de todos os alunos. As opções incluem Jardim I–III e 1º–5º ano; são nomenclaturas de referência da lista de materiais. Os três cadastros fictícios existentes foram preservados. Jardim e Infantil são reconhecidos como Educação Infantil, sem notas numéricas.

O filtro Turma aparece apenas na lista geral de alunos. Ao abrir uma turma, ficam disponíveis a busca por nome, situação e aniversários, além dos atalhos para escolher outra turma ou ver todos.

Planejamento de aulas: tipo, duração, objetivos, materiais, etapas, avaliação, continuidade, adaptações e registro após a aula. Os detalhes ficam acessíveis por atividade e são pesquisáveis; duplicar cria um novo planejamento sem copiar o resultado da aula anterior. Cadastro de turmas usa seleção de série e turno, com nome automático opcional e possibilidade de identificação adicional. Matrículas inativas aparecem em vermelho. Os 54 sobrenomes fictícios são distintos.

Criação de turma: seletor suspenso com oito séries agrupadas por etapa, seletor de turno e seleção obrigatória de professor ativo. O vínculo é gravado junto ao cadastro, permitindo que a turma apareça na conta do professor. O nome padrão é gerado automaticamente; personalização é opcional.

Notas e frequência começa com a seleção de uma turma ativa, com busca por nome/professor e filtros de turno e série. Após escolher, o nome da turma aparece no cabeçalho, com abas Notas e Frequência e atalho Escolher outra turma. Links de média, calendário e gestão que já incluem turma continuam abrindo os registros diretamente; links gerais de chamada abrem a seleção e depois a aba Frequência.

Notas por componente curricular: selecione a turma, componente e bimestre. Cada componente tem notas independentes de atividade e avaliação, média simples automática e situação conforme a média mínima da direção. A média anual por componente exige os quatro bimestres. No painel e resultados finais, selecione o componente. Frequência continua globalizada por chamada diária; em Frequência, abra Frequência acumulada da turma, com filtro por mês e nome. O boletim individual está no perfil do aluno e nos resultados finais, com impressão pelo navegador (inclusive salvar PDF). Os dados e a matriz de sete componentes são fictícios; a regra de aprovação, recuperação e frequência oficial precisa ser confirmada. Frequência de presença real usa presenças / chamadas registradas, e o boletim mostra separadamente referência que desconta somente faltas não justificadas. Não há integração com SIEPE.

Ao abrir os registros de uma turma, a tela apresenta dois botões grandes, Notas e Frequência. Notas apresenta sete botões de disciplina; somente ao clicar em um deles abre a tabela de lançamento. O botão Escolher outra disciplina retorna às opções, com confirmação caso haja alterações não salvas. Frequência começa na data civil atual de Recife (limitada ao ano letivo da turma), permite consultar datas anteriores e voltar a Hoje. Atalhos com data ou componente explícito abrem diretamente o registro solicitado. O calendário e o indicador de presença diária usam a data real; o bimestre de referência continua simulado.

Na página de acompanhamento da turma, Abrir registros é a ação primária e fica destacada acima da lista de alunos. A lista abaixo serve para consulta de perfis; a gestão de vínculos da direção permanece em seção própria após a lista.

Responsividade: ajustes específicos de tela até 760px; notas e lista de alunos usam cartões sem rolagem horizontal, mantendo as tabelas semânticas. Boletins, resultados e frequência acumulada conservam as tabelas comparativas em áreas de rolagem próprias. Desktop mantém o hero e a identidade originais. Testes cobrem celular pequeno, celular comum, tablet e desktop, incluindo navegação, registros e formulários.
