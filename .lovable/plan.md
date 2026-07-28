# Plano: Exportar dados do site antigo (Firebase) para o novo app

## Contexto
O script `scripts/export-firebase-console.js` procura a sessão do Firebase no `localStorage` com a chave `firebase:authUser:`. No site antigo (`https://financeiro-2026-gold.vercel.app/`), tanto `localStorage` quanto `sessionStorage` estão vazios de chaves Firebase/Auth. Isso pode significar:
- O usuário não está logado no site antigo.
- O site antigo não usa Firebase Auth (ou usa outro provedor).
- A sessão está em cookie `httpOnly`, IndexedDB, ou em outro formato não acessível pelo console.

## Passos do plano

1. **Verificar estado de autenticação no site antigo**
   - Abrir `https://financeiro-2026-gold.vercel.app/` em um browser controlado.
   - Confirmar se a página mostra o dashboard logado ou a tela de login.
   - Se estiver deslogado, tentar login. Se não for possível, mudar estratégia.

2. **Investigar como o site antigo armazena sessão**
   - Listar todas as chaves de `localStorage` e `sessionStorage` (não só as que contêm "firebase").
   - Verificar se há cookies de autenticação.
   - Inspecionar se `window.firebase` ou `window.firebaseConfig` existem.
   - Identificar se o site usa Firebase Auth, email/senha própria, ou outro provedor.

3. **Adaptar o script de exportação**
   - Se a sessão estiver em outro local (ex: cookie), ajustar o script para ler o token de lá.
   - Se o site não expuser o token de forma acessível, criar uma alternativa que exporta os dados via DOM (lendo os valores já renderizados na tela) ou via service account do Firebase (se o usuário tiver acesso ao projeto).

4. **Gerar e validar o JSON de exportação**
   - Executar o script ajustado no console do site antigo.
   - Garantir que o JSON contenha: lançamentos jan-jul/2026, metas mensais, metas nomeadas e saldo inicial.
   - Validar estrutura e valores antes de importar.

5. **Importar os dados no novo backend (Supabase)**
   - Usar `SUPABASE_SERVICE_ROLE_KEY` já configurado no projeto para inserir os dados vinculados ao UID da conta `guilhermeseconeneves@gmail.com` no app novo.
   - Fazer upsert em `metas_mensais` e inserção em `lancamentos`, `metas_nomeadas` e `saldos_iniciais`.
   - Verificar no app novo se os dados aparecem corretamente na visão anual, mensal e de metas.

## Entregáveis
- Script de exportação ajustado ou nova estratégia de extração.
- Arquivo `export-2026.json` validado.
- Dados importados no Supabase e confirmados visualmente no preview.

## Observação
Se o site antigo não estiver acessível ou não expuser a sessão de nenhuma forma, a alternativa será pedir o `service account` do Firebase para extrair os dados diretamente do Firestore.