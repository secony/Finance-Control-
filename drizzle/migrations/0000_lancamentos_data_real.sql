ALTER TABLE public.lancamentos ADD COLUMN IF NOT EXISTS data date;

UPDATE public.lancamentos l SET data = CASE
  WHEN extract(year from (l.created_at AT TIME ZONE 'America/Sao_Paulo'))::int = l.ano
   AND extract(month from (l.created_at AT TIME ZONE 'America/Sao_Paulo'))::int =
       array_position(ARRAY['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'], l.mes)
  THEN (l.created_at AT TIME ZONE 'America/Sao_Paulo')::date
  ELSE make_date(l.ano, array_position(ARRAY['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'], l.mes), 1)
END
WHERE l.data IS NULL;

UPDATE public.lancamentos SET semana = CASE
  WHEN extract(day from data) <= 7 THEN 1
  WHEN extract(day from data) <= 14 THEN 2
  WHEN extract(day from data) <= 21 THEN 3
  ELSE 4 END;

ALTER TABLE public.lancamentos ALTER COLUMN data SET NOT NULL;
CREATE INDEX IF NOT EXISTS lancamentos_user_data_idx ON public.lancamentos (user_id, data);
CREATE UNIQUE INDEX IF NOT EXISTS lancamentos_recorrente_mes_uniq ON public.lancamentos (recorrente_id, ano, mes) WHERE recorrente_id IS NOT NULL;