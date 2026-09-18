import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ChevronDown, Loader2, Tags } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  CATS, MESES_IDS, MESES_NOMES, type AnoData, type Lancamento, type MesId,
} from '@/lib/finance/constants';
import { fmtVal } from '@/lib/finance/logic';
import { updateLancamento } from '@/lib/finance/data';
import { cn } from '@/lib/utils';

interface Props {
  data: AnoData;
  onChanged?: () => void;
}

type Pendente = { item: Lancamento; mesId: MesId };

export function PendentesCategoria({ data, onChanged }: Props) {
  const [aberto, setAberto] = useState(false);
  const [ignorados, setIgnorados] = useState<string[]>([]);
  const [edicoes, setEdicoes] = useState<Record<string, { descricao: string; categoria: string }>>({});
  const [salvando, setSalvando] = useState<string | null>(null);
  const [salvandoTudo, setSalvandoTudo] = useState(false);

  const pendentes = useMemo<Pendente[]>(() => {
    const out: Pendente[] = [];
    MESES_IDS.forEach((mesId) => {
      data[mesId].gastos.forEach((item) => {
        if (!item.categoria) out.push({ item, mesId });
      });
    });
    return out
      .filter((p) => !ignorados.includes(p.item.id))
      .sort((a, b) => (a.item.created_at < b.item.created_at ? 1 : -1));
  }, [data, ignorados]);

  if (pendentes.length === 0) return null;

  function campos(p: Pendente) {
    return edicoes[p.item.id] ?? { descricao: p.item.descricao || '', categoria: '' };
  }

  function setCampo(id: string, patch: Partial<{ descricao: string; categoria: string }>, p: Pendente) {
    setEdicoes((prev) => ({ ...prev, [id]: { ...campos(p), ...patch } }));
  }

  async function salvar(p: Pendente) {
    const { descricao, categoria } = campos(p);
    if (!categoria) { toast.error('Escolha uma categoria.'); return; }
    setSalvando(p.item.id);
    try {
      await updateLancamento(p.item.id, {
        valor: p.item.valor,
        descricao,
        categoria,
        semana: p.item.semana,
      });
      setIgnorados((prev) => [...prev, p.item.id]);
      toast.success('Lançamento classificado!');
      onChanged?.();
    } catch (e) {
      toast.error((e as Error).message || 'Erro ao salvar.');
    } finally {
      setSalvando(null);
    }
  }

  async function salvarTudo() {
    const prontos = pendentes.filter((p) => campos(p).categoria);
    if (prontos.length === 0) { toast.error('Escolha a categoria de pelo menos um lançamento.'); return; }
    setSalvandoTudo(true);
    try {
      for (const p of prontos) {
        const { descricao, categoria } = campos(p);
        await updateLancamento(p.item.id, {
          valor: p.item.valor, descricao, categoria, semana: p.item.semana,
        });
      }
      setIgnorados((prev) => [...prev, ...prontos.map((p) => p.item.id)]);
      toast.success(`${prontos.length} ${prontos.length === 1 ? 'lançamento classificado' : 'lançamentos classificados'}!`);
      onChanged?.();
    } catch (e) {
      toast.error((e as Error).message || 'Erro ao salvar.');
    } finally {
      setSalvandoTudo(false);
    }
  }

  const n = pendentes.length;

  return (
    <Card className="border-warning/40 bg-warning/5 p-4">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex w-full items-center gap-3 text-left"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning">
          <Tags className="size-4.5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-display text-sm font-semibold">
            Você tem {n} {n === 1 ? 'saída sem categoria' : 'saídas sem categoria'}
          </span>
          <span className="block text-xs text-muted-foreground">
            Classifique agora para manter seus relatórios certinhos.
          </span>
        </span>
        <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', aberto && 'rotate-180')} />
      </button>

      {aberto ? (
        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4">
          {pendentes.map((p) => {
            const v = campos(p);
            return (
              <div key={p.item.id} className="grid gap-2 rounded-xl border border-border bg-card p-3 sm:grid-cols-[minmax(0,1fr)_11rem_auto]">
                <div className="flex min-w-0 flex-col gap-1.5">
                  <Input
                    value={v.descricao}
                    placeholder="Descrição"
                    onChange={(e) => setCampo(p.item.id, { descricao: e.target.value }, p)}
                  />
                  <p className="num text-xs text-muted-foreground">
                    {fmtVal(p.item.valor)} · {MESES_NOMES[MESES_IDS.indexOf(p.mesId)]}
                    {p.item.semana ? ` · Semana ${p.item.semana}` : ''}
                  </p>
                </div>
                <Select value={v.categoria} onValueChange={(c) => setCampo(p.item.id, { categoria: c }, p)}>
                  <SelectTrigger><SelectValue placeholder="Categoria" /></SelectTrigger>
                  <SelectContent>
                    {CATS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={salvando === p.item.id || salvandoTudo}
                  onClick={() => salvar(p)}
                >
                  {salvando === p.item.id ? <Loader2 className="size-4 animate-spin" /> : 'Salvar'}
                </Button>
              </div>
            );
          })}

          <div className="flex justify-end">
            <Button size="sm" disabled={salvandoTudo || salvando !== null} onClick={salvarTudo}>
              {salvandoTudo ? <Loader2 className="size-4 animate-spin" /> : null}
              Salvar tudo
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
