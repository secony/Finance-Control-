-- 1. Lançamentos recorrentes
CREATE TABLE public.lancamentos_recorrentes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  tipo public.lancamento_tipo NOT NULL,
  categoria text,
  valor numeric NOT NULL,
  descricao text NOT NULL DEFAULT '',
  semana smallint,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lancamentos_recorrentes TO authenticated;
GRANT ALL ON public.lancamentos_recorrentes TO service_role;
ALTER TABLE public.lancamentos_recorrentes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "rec_owner_all" ON public.lancamentos_recorrentes FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.lancamentos
  ADD COLUMN recorrente_id uuid REFERENCES public.lancamentos_recorrentes(id) ON DELETE SET NULL;

-- 2. Orçamento por categoria
CREATE TABLE public.metas_categorias (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ano integer NOT NULL,
  mes text NOT NULL,
  categoria text NOT NULL,
  valor_limite numeric NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, ano, mes, categoria)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.metas_categorias TO authenticated;
GRANT ALL ON public.metas_categorias TO service_role;
ALTER TABLE public.metas_categorias ENABLE ROW LEVEL SECURITY;
CREATE POLICY "metacat_owner_all" ON public.metas_categorias FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 3. Ajustes de saldo (reconciliação)
CREATE TABLE public.ajustes_saldo (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  ano integer NOT NULL,
  mes text NOT NULL,
  valor_informado numeric NOT NULL,
  valor_calculado_na_hora numeric NOT NULL,
  diferenca numeric NOT NULL,
  motivo text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ajustes_saldo TO authenticated;
GRANT ALL ON public.ajustes_saldo TO service_role;
ALTER TABLE public.ajustes_saldo ENABLE ROW LEVEL SECURITY;
CREATE POLICY "ajuste_owner_all" ON public.ajustes_saldo FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);