# Escola Meus Primeiros Passos

- Proposta independente em React, TypeScript, Vite e BrowserRouter.
- Não conectar serviços, credenciais, fotos ou infraestrutura da Escola Peralta.
- O portal publicado e a prévia Live Server continuam demonstrativos: dados fictícios, somente estado local. A integração real da MPP foi autorizada em etapas; ver docs/BACKEND_STATUS.md e docs/BACKEND_ARQUITETURA.md na branch backend/mpp. Preservar demo isolado e não usar dados reais nos testes.
- Conteúdo institucional centralizado em src/config/school.ts. Novos fatos e imagens exigem fonte e registro em docs/VALIDACAO_DADOS.md.
- Identidade provisória. Manter identificação de proposta independente e ilustrações conceituais.
- Respeitar prefers-reduced-motion, teclado, foco de diálogos e responsividade.
- Antes de concluir alterações de fluxo, executar typecheck, lint, testes pertinentes e build. Validar visualmente os breakpoints afetados.
- Trabalhar o backend na branch backend/mpp; não fazer merge/deploy de produção ou operações remotas além da etapa solicitada. Identificar o projeto Supabase exclusivo da MPP (ref no documento de arquitetura); não executar seed/reset remoto ou confiar em permissões de UI. Registrar decisões, arquivos, testes e próxima etapa no status.
