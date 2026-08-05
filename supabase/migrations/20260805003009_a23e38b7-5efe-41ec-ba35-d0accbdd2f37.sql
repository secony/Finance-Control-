CREATE TABLE public.contas_bancarias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  pluggy_item_id text NOT NULL,
  pluggy_account_id text NOT NULL,
  instituicao text NOT NULL,
  tipo_conta text,
  ultima_sincronizacao timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, pluggy_account_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.contas_bancarias TO authenticated;
GRANT ALL ON public.contas_bancarias TO service_role;

ALTER TABLE public.contas_bancarias ENABLE ROW LEVEL SECURITY;

CREATE POLICY conta_owner_all ON public.contas_bancarias
  FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.lancamentos
  ADD COLUMN origem text NOT NULL DEFAULT 'manual',
  ADD COLUMN pluggy_transaction_id text;

ALTER TABLE public.lancamentos
  ADD CONSTRAINT lancamentos_origem_check CHECK (origem IN ('manual','open_finance'));

CREATE UNIQUE INDEX lancamentos_pluggy_transaction_id_key
  ON public.lancamentos (pluggy_transaction_id)
  WHERE pluggy_transaction_id IS NOT NULL;