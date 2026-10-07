import { useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, HelpCircle, Loader2, Search } from 'lucide-react';
import { useServerFn } from '@tanstack/react-start';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { AnoData, MetaCategoria, MetaNomeada, Recorrente } from '@/lib/finance/constants';
import { interpretarPergunta, type ConsultaFinanceira } from '@/lib/finance/query-parser';
import { executarConsulta } from '@/lib/finance/query-run';
import { interpretarPerguntaLLM } from '@/lib/finance/pergunta-llm.functions';
import { fmtVal } from '@/lib/finance/logic';
import { cn } from '@/lib/utils';

const EXEMPLOS = [
  'quanto gastei com comida em julho',
  'quanto entrou essa semana',
  'quanto gastei esse mês',
  'qual foi meu maior gasto em agosto',
];

interface Resultado {
  pergunta: string;
  texto: string;
  valor: number | null;
  negativo: boolean;
  entendeu: boolean;
}

interface Props {
  data: AnoData;
  metasNomeadas?: MetaNomeada[];
  metasCategorias?: MetaCategoria[];
  recorrentes?: Recorrente[];
}

export function PerguntaBar({ data, metasNomeadas, metasCategorias, recorrentes }: Props) {
  const [texto, setTexto] = useState('');
  const [open, setOpen] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [res, setRes] = useState<Resultado | null>(null);
  const perguntarIA = useServerFn(interpretarPerguntaLLM);

  function aplicar(pergunta: string, q: ConsultaFinanceira) {
    const r = executarConsulta(q, data, { metasNomeadas, metasCategorias, recorrentes });
    const soGasto = q.escopo === 'lancamentos' && q.tipos.length === 1 && q.tipos[0] === 'gasto';
    setRes({
      pergunta,
      texto: r.texto,
      valor: r.quantidade === 0 || q.agregacao === 'ranking' ? null : r.valor,
      negativo: soGasto && q.agregacao !== 'saldo',
      entendeu: true,
    });
  }

  function naoEntendi(pergunta: string) {
    setRes({
      pergunta,
      texto: 'Não entendi essa pergunta. Tente perguntar de um jeito mais direto, como “quanto gastei com X em Y”.',
      valor: null,
      negativo: false,
      entendeu: false,
    });
  }

  async function responder(pergunta: string) {
    const q = interpretarPergunta(pergunta);
    if (q) {
      aplicar(pergunta, q);
      setOpen(true);
      return;
    }

    setCarregando(true);
    setRes({ pergunta, texto: 'Analisando sua pergunta…', valor: null, negativo: false, entendeu: true });
    setOpen(true);
    try {
      const viaIA = await perguntarIA({ data: { texto: pergunta } });
      if (viaIA.limite) {
        setRes({ pergunta, texto: 'Muitas perguntas seguidas, tente de novo em alguns minutos.', valor: null, negativo: false, entendeu: false });
      } else if (viaIA.consulta) aplicar(pergunta, viaIA.consulta);
      else naoEntendi(pergunta);
    } catch {
      naoEntendi(pergunta);
    } finally {
      setCarregando(false);
    }
  }

  const Icon = carregando ? Loader2 : !res?.entendeu ? HelpCircle : res.negativo ? ArrowDownRight : ArrowUpRight;

  return (
    <section className="flex flex-col gap-4">
      <form
        className="flex items-center border-b border-input focus-within:border-ring"
        onSubmit={(e) => { e.preventDefault(); if (texto.trim()) responder(texto); }}
      >
        <Search className="mr-2 size-4 shrink-0 text-muted-foreground" />
        <Input
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Quanto gastei este mês?"
          aria-label="Pergunte sobre suas finanças"
          className="h-11 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
        />
        <Button type="submit" variant="ghost" size="icon" className="shrink-0" disabled={carregando} aria-label="Enviar pergunta">
          {carregando ? <Loader2 className="size-4 animate-spin" /> : <ArrowRight className="size-4" />}
        </Button>
      </form>

      <div className="flex flex-col divide-y divide-border">
        {EXEMPLOS.map((ex) => (
          <Button
            key={ex}
            type="button"
            variant="ghost"
            onClick={() => { setTexto(ex); responder(ex); }}
            className="h-auto justify-between rounded-none px-0 py-2 text-left text-xs font-normal text-muted-foreground hover:bg-transparent hover:text-foreground"
          >
            <span className="whitespace-normal">{ex}</span><ArrowRight className="size-3.5" />
          </Button>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="pr-6 text-sm font-normal leading-relaxed text-muted-foreground">“{res?.pergunta}”</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <Icon className={cn(
              'size-5',
              carregando && 'animate-spin text-muted-foreground',
              !carregando && !res?.entendeu && 'text-muted-foreground',
              !carregando && res?.entendeu && (res.negativo ? 'text-destructive' : 'text-success'),
            )} />
            {!carregando && res?.valor != null ? (
              <p className={cn('num mt-5 text-4xl font-bold leading-none sm:text-5xl', res.negativo ? 'text-destructive' : 'text-success')}>
                {fmtVal(res.valor)}
              </p>
            ) : null}
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{res?.texto}</p>
          </div>

          <Button variant="secondary" className="mt-1" onClick={() => setOpen(false)} disabled={carregando}>Fechar</Button>
        </DialogContent>
      </Dialog>
    </section>
  );
}