# Migração Firebase → Supabase (Controle Financeiro)

Vou portar o app HTML (2075 linhas) para o projeto TanStack Start atual, trocando Firebase por Supabase Cloud, **sem alterar visual/CSS**. A UI, textos, animações e classes ficam idênticos ao arquivo enviado.

## 1. Backend (Lovable Cloud / Supabase)

Ativar Lovable Cloud e aplicar migração com o schema proposto, com um ajuste:

- `lancamentos(id, user_id, ano, mes, tipo, categoria, semana, valor, descricao, created_at)` — `tipo` como enum `gasto|receita|rendimento`, `categoria` e `semana` só usados quando `tipo='gasto'`.
- `metas_mensais(id, user_id, ano, mes, valor_meta)` — unique `(user_id, ano, mes)`. Vazio = padrão R$500 no client (não gravar linha).
- `metas_nomeadas(id, user_id, ano, nome, valor_alvo, valor_atual, prazo_desejado, created_at)`.
- **Ajuste proposto:** adicionar `saldos_iniciais(user_id, ano, valor_inicial)` para materializar o "saldo inicial por ano". No app atual isso é derivado; em relacional fica mais simples ter a linha explícita e cair no fallback (dezembro do ano anterior) quando não existir. Motivo: evita recalcular a cadeia inteira toda vez que o ano muda e permite override manual futuro.
- RLS ligado em todas as tabelas, policies `user_id = auth.uid()` para SELECT/INSERT/UPDATE/DELETE. Grants para `authenticated` + `service_role`. Nada exposto a `anon`.

## 2. Auth

- Supabase Auth email/senha (mesma UX do Firebase).
- Tela cheia com tabs "Entrar" / "Criar conta" reproduzida 1:1 do HTML enviado.
- Splash → auth → app com o mesmo fade que existe hoje.
- Mensagens de erro traduzidas PT-BR: usuário não encontrado, senha incorreta, e-mail já cadastrado, senha fraca (mapeadas dos códigos do Supabase).
- Rota `/auth` pública; app principal atrás de `_authenticated/` (gate gerenciado da integração).

## 3. Estrutura React (mantendo UI)

Para não reescrever visualmente, preservo o CSS inline como um único stylesheet global e quebro em componentes finos que produzem o mesmo DOM:

- `src/styles/legacy.css` — CSS do arquivo colado, sem mudanças.
- `src/routes/_authenticated/dashboard.tsx` (`/dashboard`) — shell com topbar, sidebar, ano selector, modais.
- `src/routes/auth.tsx` — tela de login/registro.
- `src/routes/index.tsx` — redireciona logado→`/dashboard`, deslogado→`/auth`.
- `src/lib/finance/` — lógica pura portada: `computeMes`, `computeSaldos`, `calcularScore`, `calcularPrevisoes`, `calcularProgressoMeta`, categorias, semanas.
- `src/lib/finance/supabase-hooks.ts` — `useLancamentos(ano)`, `useMetasMensais(ano)`, `useMetasNomeadas(ano)` com React Query + subscription `postgres_changes` invalidando o cache.
- `src/lib/finance/export.ts` — CSV + PDF (jsPDF) portados do HTML.

## 4. CRUD e Realtime

- Modal único com abas gasto/receita/rendimento → `insert/update/delete` em `lancamentos`.
- Meta mensal: se input vazio, `delete` da linha (volta ao default R$500 no client). Senão `upsert`.
- Metas nomeadas: CRUD completo em `metas_nomeadas`.
- Troca de ano: query key inclui ano; se `saldos_iniciais` não tem linha para aquele ano, client calcula fallback = saldo acumulado até dez do ano anterior.
- Realtime: um canal por tabela filtrado por `user_id`, invalidando as queries relevantes ao receber INSERT/UPDATE/DELETE.

## 5. Preservação da lógica

Portadas em TS puro, testáveis, sem tocar no banco:
- `computeMes(mesId)` — somas + breakdown por categoria/semana.
- `computeSaldos()` — acumulado mês a mês partindo do saldo inicial do ano.
- `calcularScore(mesId)` — 5 componentes (meta, %gasto, constância, tendência, diversificação).
- `calcularPrevisoes(mesId)` — projeção 6/12 meses via média dos últimos 3 meses com dados.
- `calcularProgressoMeta()` — progresso das metas nomeadas.

## 6. Script de migração Firestore → Postgres

Entregue como `scripts/migrate-firestore.mjs` (Node, roda fora do app):
- Lê com `firebase-admin` usando service account JSON local (input do usuário).
- Percorre `users/{uid}/{ano}/{mes}/{gastos|receitas|rendimentos}`, `users/{uid}/{ano}/metas`, `users/{uid}/{ano}/metas_nomeadas/itens/*`.
- Insere no Supabase via `@supabase/supabase-js` com `SERVICE_ROLE_KEY`, mapeando UID do Firebase → UID do Supabase (tabela `uid_map` opcional que o usuário preenche antes de rodar, já que os UIDs são diferentes entre os dois sistemas).
- Idempotente: usa `upsert` em chaves naturais.
- README com passo-a-passo. **Firebase não é apagado** — o script só lê.

## 7. Fora de escopo desta etapa
- Nenhuma mudança visual/CSS.
- Sem reset de senha, sem OAuth, sem PWA changes.
- CSV/PDF continuam funcionando idênticos, só trocando a fonte dos dados.

## Perguntas rápidas antes de implementar

1. **UIDs do Firebase vs Supabase:** você quer que o script gere o `uid_map` a partir dos e-mails (assumindo que você recadastra as mesmas contas no Supabase) ou você fornece o mapeamento manualmente? Como é só você usando, o mais rápido é: você cria sua conta no Supabase, me passa o novo UID, e o script mapeia o UID Firebase antigo → seu novo UID Supabase.

2. **Ativo o Lovable Cloud agora e começo pela migração de schema + auth + shell React (sem CRUD ainda), ou você prefere um único PR grande com tudo?** Recomendo faseado: (a) Cloud + schema + auth, (b) shell + leitura + realtime, (c) CRUD + score/previsões, (d) export + script de migração. Cada fase testável antes da próxima.
