import { createFileRoute } from '@tanstack/react-router';

/** Endpoint chamado diariamente pelo cron para sincronizar todas as contas conectadas. */
export const Route = createFileRoute('/api/public/hooks/pluggy-sync')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const apikey = request.headers.get('apikey') ?? '';
        const aceitos = [process.env['SUPABASE_ANON_KEY'], process.env['SUPABASE_PUBLISHABLE_KEY']]
          .filter((k): k is string => !!k);
        if (!aceitos.length || !aceitos.includes(apikey)) {
          return new Response(JSON.stringify({ error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          });
        }
        try {
          const { sincronizarTodas } = await import('@/lib/finance/pluggy.server');
          const results = await sincronizarTodas(null);
          return new Response(JSON.stringify({ ok: true, results }), {
            headers: { 'Content-Type': 'application/json' },
          });
        } catch (e) {
          return new Response(JSON.stringify({ ok: false, error: (e as Error).message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
          });
        }
      },
    },
  },
});
