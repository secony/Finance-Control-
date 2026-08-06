import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';

/** Sincroniza agora todas as contas conectadas do usuário logado. */
export const sincronizarAgora = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { sincronizarTodas } = await import('./pluggy.server');
    const results = await sincronizarTodas(context.userId);
    return {
      importados: results.reduce((a, r) => a + r.importados, 0),
      contas: results.length,
      erros: results.filter((r) => r.erro).map((r) => r.erro as string),
      transacoes: results.flatMap((r) => r.transacoes),
    };
  });

/** Lista as contas de um item já conectado no Pluggy, para o usuário escolher. */
export const listarContasPluggy = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ itemId: z.string().min(10) }).parse(input))
  .handler(async ({ data }) => {
    const { listarContasDoItem } = await import('./pluggy.server');
    return listarContasDoItem(data.itemId);
  });
