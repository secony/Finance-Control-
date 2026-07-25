# Script de migração Firestore → Lovable Cloud

Migra os dados do app antigo (Firebase) para o novo backend (Supabase/Postgres).
Roda uma vez, fora do app. **Não apaga nada do Firebase.**

## Passos

1. **Crie sua conta no novo app** (via tela de login em `/auth`). Copie o UID gerado (você consegue vê-lo no dashboard do Cloud → Users).
2. **Baixe o service account do Firebase** (Console → Configurações do projeto → Contas de serviço → Gerar nova chave). Salve como `firebase-sa.json`.
3. **Pegue o `SUPABASE_SERVICE_ROLE_KEY`** — no Cloud, Advanced settings. Nunca commite.
4. Instale as deps:
   ```bash
   cd scripts && npm init -y && npm i firebase-admin @supabase/supabase-js
   ```
5. Rode:
   ```bash
   FIREBASE_SERVICE_ACCOUNT=./firebase-sa.json \
   SUPABASE_URL=https://<ref>.supabase.co \
   SUPABASE_SERVICE_ROLE_KEY=sb_secret_xxx \
   FIREBASE_UID=<uid_antigo_no_firebase> \
   SUPABASE_UID=<uid_novo_no_supabase> \
   ANOS=2026 \
   node migrate-firestore.mjs
   ```
6. Confira no app novo. Se estiver tudo certo, você pode apagar os dados do Firebase quando quiser.

O script é **idempotente para metas** (upsert) e apenas insere lançamentos — se rodar duas vezes, os lançamentos vão duplicar. Para re-rodar limpe as tabelas antes.
