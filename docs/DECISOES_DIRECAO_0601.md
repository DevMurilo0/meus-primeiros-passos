# MPP — decisões da direção e apresentação (06/01/2027)

Material de reunião, não política oficial. Registrar opção aprovada, responsável e data fora do repositório público quando contiver informação privada. Nenhum aluno, responsável ou credencial real deve entrar na demonstração. As opções abaixo não ativam nada automaticamente.

## 1. Decisões a confirmar

| Pergunta à direção | Opções para discussão | Impacto prático | Bloqueado enquanto não decidir |
|---|---|---|---|
| Como avaliar no Fundamental e na Educação Infantil? | Fundamental: combinação de atividade/prova, pesos, faixa, arredondamento, mínimo e casos incompletos conforme regimento; Infantil: registros descritivos sem nota numérica | Define boletim, revisão e critérios consistentes | Médias oficiais, resultados calculados e publicação |
| Como funciona a recuperação? | Por bimestre ou anual; substituição, composição ou outra regra do regimento; datas e responsáveis | Altera cálculo e histórico de avaliações | Recuperação automática e consolidação |
| Como registrar e apurar frequência? | Confirmar unidade (dia/aula), dias elegíveis, tratamento de falta justificada, mínimo e correção auditada | Define denominador e leitura oficial; justificativa não equivale automaticamente a presença | Finalização e percentual oficial de aprovação |
| Quem fecha, reabre e corrige bimestres/ano? | Direção exclusiva ou revisão do professor seguida de aprovação; definir prazo, motivo e trilha de correção | Evita alteração retroativa sem controle | Fechamento/reabertura e aprovação final |
| Qual calendário é oficial? | Informar início/fim do ano e bimestres, dias letivos, feriados, reposições e revisão | Habilita chamada em dia autorizado | Publicação do calendário e chamada operacional sem datas oficiais |
| Quem publica notas, resultados, tarefas e avisos e quando? | Publicação pela direção ou fluxo de solicitação/revisão docente; por período ou item; procedimento de correção posterior | Família vê somente registros publicados e chamadas finalizadas | Fluxo de publicação real e revisão de resultados anuais em rascunho pelo professor (hoje só direção) |
| Planejamento geral sem disciplina no Fundamental é necessário? | Manter componente obrigatório ou aprovar modalidade coletiva com escopo próprio; Infantil já aceita componente nulo | Define vínculo e quem pode ler/editar plano geral | Nova modalidade sem disciplina no Fundamental; regra atual permanece |
| Como corrigir turma ou série cadastrada incorretamente após uso? | Criar nova série/turma e transferir conforme procedimento; ou correção histórica excepcional auditada após avaliação/backup | Preserva histórico, evita reinterpretação retroativa | Alteração de série usada ou reclassificação de turma com registros; correção excepcional |
| Quem será a primeira direção e quem autoriza contas? | Nomear responsável institucional verificado e substituto; processo de verificação de professor, aluno e responsável | Define a cadeia de acesso e revogação | Primeiro administrador e provisionamento de contas reais |
| Como proteger e recuperar contas? | MFA para direção/ações privilegiadas, convites fechados, SMTP institucional, expiração/recuperação assistida e revogação; confirmar contatos e tratamento de perda do MFA | Reduz tomada de conta e acesso indevido | Convites/recuperação reais, autorização de uso com dados reais |
| Quais dados de menores podem ser coletados e por quanto tempo? | Definir minimização, acesso restrito, motivo de coleta, retenção/descarte autorizado e verificação familiar; consultar responsável de privacidade | Limita exposição de cadastro, justificativas e observações; define atendimento a solicitações | Cadastro real, política de retenção/descarte e acesso a anos anteriores |
| Como serão os backups e a continuidade? | Definir responsável, frequência, retenção protegida, metas de perda/retorno, teste periódico de restauração e contingência | Reduz risco de perda e permite provar recuperação | Uso real e aplicação remota até restauração validada e autorização expressa |

Não aprovar por silêncio. A regra acadêmica, a política de privacidade e o calendário precisam ser registrados e revisados antes de desenvolver operações dependentes. Nenhuma opção é uma recomendação legal ou valor escolar já aprovado.

## 2. Roteiro curto da demonstração

1. Abrir o site institucional e mostrar identidade, localização/contato e entrada do Portal Escolar.
2. Entrar na demonstração do professor com conta fictícia; escolher a turma explicitamente, depois o bimestre. Mostrar notas por disciplina e o significado de campo vazio.
3. Mostrar chamada coletiva, exceções e desfazer local, depois ficha individual e resultado final demonstrativo.
4. Mostrar planejamento/calendário e voltar ao seletor; entrar na área familiar fictícia, mostrando Notas, Faltas, Tarefas e Avisos. Não apresentar dados fictícios como reais.
5. Explicar: “O backend da MPP foi preparado em branch separada, com banco relacional, regras de acesso e operações auditadas. Os testes alternativos locais usam dados sintéticos e claims simuladas; ainda precisamos validar Auth/REST, concorrência, persistência e restauração na stack oficial. A demonstração não está conectada ao banco real. Regras escolares e publicação dependem da direção.”
6. Percorrer as perguntas da seção 1 e registrar encaminhamentos, sem prometer datas de entrada em produção antes dos gates.

## 3. Plano B offline

- Antes da reunião, seguir o checklist C de [BACKEND_VALIDACAO.md](BACKEND_VALIDACAO.md): gerar e testar com npm run build:offline e npm run test:offline, manter cópia local e abrir no navegador com internet desativada. Testar a navegação e imagens na máquina que será usada.
- Se o link público falhar, usar o pacote demonstrativo local preparado; não alterar a Vercel nem mudar para modo real.
- Se o navegador também falhar, usar capturas locais feitas previamente do seletor, turma/bimestre, chamada, ficha e portal familiar; apresentar a sequência verbalmente. Capturas devem usar só fixtures.
- Falha no ambiente real não é resolvida usando Escola Peralta ou liberando permissões. Não demonstrar login real ou durabilidade como verificados.

Validação oficial e roteiro de publicação (somente após autorização): [BACKEND_VALIDACAO.md](BACKEND_VALIDACAO.md). Diário: [BACKEND_STATUS.md](BACKEND_STATUS.md).
