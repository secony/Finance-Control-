# App inteiro no estilo Mobills, em azul escuro (Lote 1 + 2)

Este pacote **substitui** o `lote1-inicio-mobills.zip` anterior (inclui tudo dele).

## Aplicar (PowerShell, na raiz do repositório)
```
git checkout -b app-azul
Expand-Archive -Path .\app-azul-lote1-2.zip -DestinationPath . -Force
node aplicar-edicoes.mjs
git rm src/components/finance/floating-add-button.tsx
Remove-Item aplicar-edicoes.mjs, LEIA-ME.md
bun install
npx tsc --noEmit
bun run dev
```
`aplicar-edicoes.mjs` faz as 4 edições pequenas em `_app.tsx`, `_app.index.tsx`, `export.ts` (cor do botão do PDF)
e `AGENTS.md`. Se algum trecho não for encontrado, ele **não altera aquele arquivo** e diz qual edição fazer à mão:

- `_app.tsx`: importar `BottomNav`; trocar `px-4 py-6` do `<main>` por `px-4 pb-24 pt-6 ... lg:pb-6`; renderizar
  `<BottomNav ano={search.ano} mesAtual={new Date().getMonth() + 1} onNovo={() => ctx.openNovoLancamento()} onMais={() => setNavOpen(true)} />` antes de `<LancamentoModal`.
- `_app.index.tsx`: passar `onVerContas={() => navigate({ to: '/contas', search: (p) => ({ ano: p.ano }) })}` ao `DashboardView`.
- `export.ts`: trocar `#7c3aed` por `#2563eb`.

Depois de conferir, `git add -A`, commit, merge na `main` e `git push` (sem force). Publique no Lovable.

## O que mudou
- **Cor:** azul no lugar do violeta. Fundo `#080A0F`, azul `#388CF0`, cabeçalho `#12366A`. Para casar com o azul exato do portfólio,
  altere só `--primary`, `--ring`, `--accent`, `--hero` e `--sidebar-*` em `src/styles.css`.
- **Todas as telas:** Início, Mês, Anual, Metas, Fixos, Relatórios, Contas, login e nova senha, com cards, ícones em círculo e raios maiores.
  `PageShell` e `SectionCard` unificam largura, cabeçalho e cards (corrige o alinhamento diferente entre rotas).
- **Novo:** Leitura do dia, ritmo de gastos, rosca por categoria (Início, Mês, Anual), entradas × saídas por mês (Anual),
  barra inferior no celular, aviso de "prazo em risco" nas metas, confirmação ao desconectar conta.
- **Correções de auditoria:** borda dos campos com contraste ≥ 3:1, `h1` real em todas as telas, tabela do Mês sem `role="button"`
  em `<tr>`, gráfico anual sem meses futuros, animações respeitam movimento reduzido, textos mínimos de 12px,
  menu reorganizado (Planejamento / Dados) e "Fixos" renomeado para "Lançamentos fixos".

## Validado e não validado
Validado no meu ambiente: tipos (`tsc`) de todos os arquivos, 10 testes da lógica, renderização no servidor de 9 telas
(com e sem dados) e o script de edições (LF, CRLF, repetição e falha segura).
**Não validado:** aparência real, comportamento no celular, o `Link`/`useSearch` do TanStack com o seu `routeTree`,
e os componentes `ui/*` reais (usei versões simplificadas só para tipar). O `tsc` do seu projeto é o juiz final.
Mande capturas do desktop e do celular para eu ajustar o que não ficar bom.
