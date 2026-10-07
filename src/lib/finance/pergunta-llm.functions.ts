import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { CATS, MESES_IDS } from './constants';
import type { ConsultaFinanceira } from './query-parser';

const janelaSchema = z.union([
  z.object({ kind: z.literal('hoje') }),
  z.object({ kind: z.literal('ontem') }),
  z.object({ kind: z.literal('semana') }),
  z.object({ kind: z.literal('mesCorrente') }),
  z.object({ kind: z.literal('mesPassado') }),
  z.object({ kind: z.literal('mes'), mes: z.enum(MESES_IDS) }),
  z.object({ kind: z.literal('trimestre') }),
  z.object({ kind: z.literal('ano') }),
  z.object({ kind: z.literal('ultimosNDias'), n: z.number().int().min(1).max(730) }),
  z.object({
    kind: z.literal('intervalo'),
    inicio: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    fim: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  }),
]);

const consultaSchema = z.object({
  escopo: z.enum(['lancamentos', 'metas', 'orcamento', 'recorrentes']).default('lancamentos'),
  agregacao: z.enum(['soma', 'contagem', 'maior', 'menor', 'media', 'percentual', 'saldo', 'ranking']).default('soma'),
  tipos: z.array(z.enum(['gasto', 'receita', 'rendimento'])).min(1).default(['gasto']),
  categorias: z.array(z.enum([...CATS, 'Rendimento'] as unknown as [string, ...string[]])).nullable().default(null),
  excluirCategorias: z.array(z.enum([...CATS, 'Rendimento'] as unknown as [string, ...string[]])).optional(),
  textoLivre: z.string().max(60).nullable().optional(),
  janela: janelaSchema.default({ kind: 'mesCorrente' }),
  compararCom: janelaSchema.optional(),
  metaNome: z.string().max(60).nullable().optional(),
});

const PROMPT = `Você converte perguntas em português sobre finanças pessoais em um JSON de consulta.
Responda SOMENTE com json válido, sem texto extra.

Formato do json:
{
  "escopo": "lancamentos" | "metas" | "orcamento" | "recorrentes",
  "agregacao": "soma" | "contagem" | "maior" | "menor" | "media" | "percentual" | "saldo" | "ranking",
  "tipos": array com "gasto" | "receita" | "rendimento",
  "categorias": array de categorias oficiais ou null,
  "excluirCategorias": array de categorias oficiais (opcional),
  "textoLivre": termo a buscar na descrição do lançamento, ou null,
  "janela": {"kind":"hoje"|"ontem"|"semana"|"mesCorrente"|"mesPassado"|"trimestre"|"ano"} ou {"kind":"mes","mes":"jan".."dez"} ou {"kind":"ultimosNDias","n":numero} ou {"kind":"intervalo","inicio":"aaaa-mm-dd","fim":"aaaa-mm-dd"},
  "compararCom": mesma estrutura de janela (opcional, só quando a pergunta compara dois períodos),
  "metaNome": nome da meta citada, ou null
}

Categorias oficiais: ${CATS.join(', ')}.
Meses válidos: ${MESES_IDS.join(', ')}.
Se a pergunta não tiver nada a ver com finanças, responda {"erro": true}.`;

/** Fallback por IA quando o parser regex não reconhece a pergunta. */
const LIMITE_HORA = 30;

export const interpretarPerguntaLLM = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ texto: z.string().min(1).max(300) }).parse(input))
  .handler(async ({ data, context }): Promise<{ consulta: ConsultaFinanceira | null; limite?: boolean }> => {
    const apiKey = process.env['LOVABLE_API_KEY'];
    if (!apiKey) return { consulta: null };

    // Limite por usuário: 30 chamadas por hora (tabela sem acesso direto do cliente).
    const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
    const agora = Date.now();
    await supabaseAdmin.from('uso_ia').delete().lt('created_at', new Date(agora - 86400000).toISOString());
    const { count } = await supabaseAdmin.from('uso_ia').select('id', { count: 'exact', head: true })
      .eq('user_id', context.userId).gte('created_at', new Date(agora - 3600000).toISOString());
    if ((count ?? 0) >= LIMITE_HORA) return { consulta: null, limite: true };
    await supabaseAdmin.from('uso_ia').insert({ user_id: context.userId });

    try {
      const res = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Lovable-API-Key': apiKey,
          'X-Lovable-AIG-SDK': 'fetch',
        },
        body: JSON.stringify({
          model: 'google/gemini-3.8-flash',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: PROMPT },
            { role: 'user', content: data.texto },
          ],
        }),
      });

      if (!res.ok) {
        console.error('[interpretarPerguntaLLM] gateway', res.status, await res.text());
        return { consulta: null };
      }

      const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const bruto = json.choices?.[0]?.message?.content;
      if (!bruto) return { consulta: null };

      const limpo = bruto.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
      const parsed = JSON.parse(limpo) as Record<string, unknown>;
      if (parsed['erro']) return { consulta: null };

      const ok = consultaSchema.safeParse(parsed);
      if (!ok.success) return { consulta: null };
      return { consulta: ok.data as ConsultaFinanceira };
    } catch (err) {
      console.error('[interpretarPerguntaLLM]', err);
      return { consulta: null };
    }
  });
