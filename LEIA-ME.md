# App inteiro no estilo Mobills, em azul escuro + pendências da auditoria

Este pacote **substitui** os anteriores (`lote1-inicio-mobills.zip` e `app-azul-lote1-2.zip`). Contém tudo.

## Aplicar (PowerShell, na raiz do repositório)
```
git checkout -b app-azul
Expand-Archive -Path .\app-azul-completo.zip -DestinationPath . -Force
node aplicar-edicoes.mjs
git rm src/components/finance/floating-add-button.tsx
Remove-Item aplicar-edicoes.mjs, LEIA-ME.md
bun install
npx tsc --noEmit
npx tsx --test src/lib/finance/logic.test.ts src/lib/finance/csv.test.ts src/lib/finance/insights.test.ts
bun run dev
```
`aplicar-edicoes.mjs` edita 8 arquivos existentes (`_app.tsx`, `_app.index.tsx`, `export.ts`, `logic.ts`, `boas-vindas-modal.tsx`,
`pergunta-bar.tsx`, `AGENTS.md`). Cada arquivo é tudo-ou-nada: se um trecho não for encontrado, aquele arquivo **não é alterado**
e o script diz qual edição fazer à mão; os outros arquivos são aplicados normalmente. Rodar de novo não duplica nada.
Depois de conferir no navegador: `git add -A`, commit, merge na `main`, `git push` (sem force) e Publish no Lovable.

## Pendências da auditoria corrigidas neste pacote
- **Moeda negativa:** `R$-50,00` agora sai `−R$50,00` (telas e PDFs). Valor que arredonda para zero não ganha sinal.
- **Frase do score:** "por causa **de o** percentual…" agora é "por causa **do** percentual…" (e "da", conforme o caso).
- **Carregando:** esqueleto no formato da tela no lugar do texto "Carregando dados…" (`loading-skeleton.tsx`).
- **PDF bloqueado:** se o navegador bloquear a janela, aparece um aviso em vez de nada acontecer.
- **CSV seguro:** aspas escapadas e fórmulas neutralizadas (`=`, `+`, `-`, `@`), porque as descrições vêm do banco (`csv.ts`).
- **Acessibilidade dos modais:** `DialogDescription` (oculta) nos modais de boas-vindas e de pergunta.
- **Testes novos da lógica financeira** (`logic.test.ts`, 11 testes): moeda, totais, saldo com ajuste, previsões, metas e a frase do score.

## Validado e não validado
Validado no meu ambiente: os 27 testes (11 de lógica, 6 de CSV, 10 do assistente); os testes novos de moeda e de gramática
**falhavam antes** das correções e passam depois; o script em arquivos com final de linha LF e CRLF, repetido duas vezes e
com falha de um trecho; tipos do CSV, da lógica e do esqueleto. Os testes rodam com `tsx`; não testei com `bun test`.
**Não validado:** aparência real, celular, o `Link`/`useSearch` com o seu `routeTree`, os componentes `ui/*` reais e as edições
em arquivos grandes (testei o script com os trechos reais copiados do seu código, não com os arquivos inteiros).
O `tsc` do seu projeto é o juiz final.
