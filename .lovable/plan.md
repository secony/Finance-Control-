## Objetivo

Trazer os dados do site antigo (Firebase/Firestore) para o app novo, apenas de **janeiro a julho de 2026**: lançamentos (gastos, receitas, rendimentos), metas mensais, metas nomeadas e saldo inicial. Nada é apagado no Firebase.

## O que preciso de você (2 passos)

1. **Criar a conta no app novo** (tela de login) e me avisar o e-mail usado. Vou usar esse e-mail para descobrir seu ID de usuário e vincular os dados a ele.
2. **Me enviar os dados do Firebase** de uma destas formas (escolha a mais fácil):
   - **A. Colar um JSON** — no site antigo logado, abrir o console do navegador e rodar um script que eu forneço; ele imprime todos os dados de 2026 em JSON, você copia e cola aqui. (Mais simples, sem chaves de acesso.)
   - **B. Arquivo de export** — se você já tiver um export do Firestore em JSON, é só anexar aqui.
   - **C. Service account** — usar o script `scripts/migrate-firestore.mjs` que já existe no projeto, rodando na sua máquina com a chave de serviço do Firebase. (Requer Node instalado e a chave JSON; a chave nunca entra no projeto.)

## O que eu faço

- Se A ou B: leio o JSON, converto para o formato das tabelas e insiro as linhas diretamente no banco do app (só os meses jan–jul/2026).
- Se C: ajusto o script para filtrar só jan–jul/2026 e te passo o passo a passo do comando.
- Depois da importação, confiro no app: totais por mês, saldo acumulado, metas e metas nomeadas batendo com o site antigo.

## Detalhes técnicos

- Destino: `lancamentos` (tipo gasto/receita/rendimento, categoria, semana, valor, descrição, data), `metas_mensais`, `metas_nomeadas`, `saldos_iniciais`.
- Import feito com `user_id` fixo (o seu), respeitando as regras de acesso já existentes.
- Import idempotente: antes de reinserir, checo se já existem linhas de 2026 para evitar duplicatas.

## Próximo passo

Me diga qual opção (A, B ou C) prefere e o e-mail da conta nova — se for A, já te mando o script para colar no console do site antigo.
