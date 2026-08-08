import { useState } from 'react';
import { Search, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import type { AnoData } from '@/lib/finance/constants';
import { interpretarPergunta } from '@/lib/finance/query-parser';
import { executarConsulta } from '@/lib/finance/query-run';

const EXEMPLOS = [
  'quanto gastei com comida em julho',
  'quanto entrou essa semana',
  'quanto gastei esse mês',
  'qual foi meu maior gasto em agosto',
];

export function PerguntaBar({ data }: { data: AnoData }) {
  const [texto, setTexto] = useState('');
  const [resposta, setResposta] = useState<string | null>(null);
  const [erro, setErro] = useState(false);

  function responder(pergunta: string) {
    const q = interpretarPergunta(pergunta);
    if (!q) {
      setErro(true);
      setResposta("Não entendi essa pergunta, tenta perguntar de um jeito mais direto tipo \u201Cquanto gastei com X em Y\u201D.");
      return;
    }
    setErro(false);
    setResposta(executarConsulta(q, data).texto);
  }

  return (
    <section className="flex flex-col gap-3">
      <form
        className="flex items-center gap-2"
        onSubmit={(e) => { e.preventDefault(); responder(texto); }}
      >
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Pergunte: quanto gastei com comida em julho?"
            aria-label="Pergunte sobre suas finanças"
            className="h-12 pl-9"
          />
        </div>
        <Button type="submit" className="h-12 shrink-0">
          <Sparkles className="size-4" /> Perguntar
        </Button>
      </form>

      {resposta ? (
        <Card className={`p-5 text-sm leading-relaxed ${erro ? 'border-destructive/40' : 'border-primary/30 bg-primary/5'}`}>
          {resposta}
        </Card>
      ) : (
        <div className="flex flex-wrap gap-2">
          {EXEMPLOS.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => { setTexto(ex); responder(ex); }}
              className="rounded-full border border-border px-3 py-1 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {ex}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
