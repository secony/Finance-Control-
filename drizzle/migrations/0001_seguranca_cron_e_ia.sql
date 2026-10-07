CREATE TABLE public.config_interna (
  chave text PRIMARY KEY,
  valor text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.config_interna TO service_role;
ALTER TABLE public.config_interna ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.uso_ia (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.uso_ia TO service_role;
ALTER TABLE public.uso_ia ENABLE ROW LEVEL SECURITY;
CREATE INDEX uso_ia_user_created_idx ON public.uso_ia (user_id, created_at);