
CREATE TYPE public.lancamento_tipo AS ENUM ('gasto','receita','rendimento');

CREATE TABLE public.lancamentos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ano INT NOT NULL,
  mes TEXT NOT NULL CHECK (mes IN ('jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez')),
  tipo public.lancamento_tipo NOT NULL,
  categoria TEXT,
  semana SMALLINT CHECK (semana BETWEEN 1 AND 4),
  valor NUMERIC(14,2) NOT NULL CHECK (valor > 0),
  descricao TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_lancamentos_user_ano_mes ON public.lancamentos(user_id, ano, mes);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lancamentos TO authenticated;
GRANT ALL ON public.lancamentos TO service_role;
ALTER TABLE public.lancamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "lanc_owner_all" ON public.lancamentos FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.metas_mensais (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ano INT NOT NULL,
  mes TEXT NOT NULL CHECK (mes IN ('jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez')),
  valor_meta NUMERIC(14,2) NOT NULL CHECK (valor_meta > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, ano, mes)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.metas_mensais TO authenticated;
GRANT ALL ON public.metas_mensais TO service_role;
ALTER TABLE public.metas_mensais ENABLE ROW LEVEL SECURITY;
CREATE POLICY "meta_owner_all" ON public.metas_mensais FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.metas_nomeadas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ano INT NOT NULL,
  nome TEXT NOT NULL,
  valor_alvo NUMERIC(14,2) NOT NULL CHECK (valor_alvo > 0),
  valor_atual NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (valor_atual >= 0),
  prazo_desejado DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_metas_nomeadas_user_ano ON public.metas_nomeadas(user_id, ano);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.metas_nomeadas TO authenticated;
GRANT ALL ON public.metas_nomeadas TO service_role;
ALTER TABLE public.metas_nomeadas ENABLE ROW LEVEL SECURITY;
CREATE POLICY "goal_owner_all" ON public.metas_nomeadas FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.saldos_iniciais (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ano INT NOT NULL,
  valor_inicial NUMERIC(14,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, ano)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saldos_iniciais TO authenticated;
GRANT ALL ON public.saldos_iniciais TO service_role;
ALTER TABLE public.saldos_iniciais ENABLE ROW LEVEL SECURITY;
CREATE POLICY "saldo_owner_all" ON public.saldos_iniciais FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER PUBLICATION supabase_realtime ADD TABLE public.lancamentos;
ALTER PUBLICATION supabase_realtime ADD TABLE public.metas_mensais;
ALTER PUBLICATION supabase_realtime ADD TABLE public.metas_nomeadas;
ALTER PUBLICATION supabase_realtime ADD TABLE public.saldos_iniciais;
