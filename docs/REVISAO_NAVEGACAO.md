# Revisão da navegação e performance

- Cabeçalho horizontal: cinco destinos institucionais, acesso ao portal e menu oculto acima de 1000 px. O diálogo mobile usa semântica nativa, trava de rolagem, foco, Escape, clique externo, fechamento por seleção e saída animada.
- Marca: preservado o original de 130 × 107 px. A ampliação de 390 × 321 px é derivada, com filtro de nitidez moderado; não é fonte vetorial ou nova arte.
- Performance: portal em chunk sob demanda, loops fora da tela pausados, entradas fotográficas usando transformação e opacidade, prioridade de rede concentrada na foto principal, efeitos de ponteiro limitados a um frame.
- Validação: testes de cabeçalho nas nove larguras solicitadas, interação e axe no menu, testes do index.html em servidor estático e navegação do portal. Capturas existentes de 1440/390 px permanecem automatizadas.
- O workflow coleta auditoria npm sem atualizar dependências e medições de laboratório antes/depois em Chromium, cache frio, perfil desktop e mobile com CPU 4× e rede limitada. Também tenta Lighthouse mobile. Consulte os artefatos do workflow. A maior interação observada não equivale ao INP de campo; nenhuma meta é considerada atingida sem medição.
- Não foram alterados backend, dados demonstrativos ou Escola Peralta.
