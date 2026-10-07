import { createFileRoute } from '@tanstack/react-router';
import { createHash, timingSafeEqual } from 'crypto';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Comparação em tempo constante (hash antes para igualar tamanhos). */
function igual(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest();
  const hb = createHash('sha256').update(b).digest();
  return timingSafeEqual(ha, hb) && a.length === b.length;
}

/** Endpoint chamado diariamente pelo cron para sincronizar todas as contas conectadas. */
export const Route = createFileRoute('/api/public/hooks/pluggy-sync')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const recebido = request.headers.get('x-cron-secret') ?? '';
        try {
          const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
          // Segredo: variável CRON_SECRET (se definida) ou o segredo interno guardado no banco
          // (tabela sem acesso pelo cliente), que é o mesmo usado pelo agendamento diário.
          const aceitos: string[] = [];
          const env = process.env['CRON_SECRET'];
          if (env) aceitos.push(env);
          const { data } = await supabaseAdmin
            .from('config_interna').select('valor').eq('chave', 'cron_secret').maybeSingle();
          if (data?.valor) aceitos.push(data.valor);
          if (!recebido || !aceitos.length || !aceitos.some((s) => igual(recebido, s))) {
            return json({ error: 'não autorizado' }, 401);
          }
          const { sincronizarTodas } = await import('@/lib/finance/pluggy.server');
          const results = await sincronizarTodas(null);
          return json({ ok: true, contas: results.length, importados: results.reduce((a, r) => a + r.importados, 0) });
        } catch (e) {
          console.error('[pluggy-sync]', e);
          return json({ error: 'erro interno' }, 500);
        }
      },
    },
  },
});
