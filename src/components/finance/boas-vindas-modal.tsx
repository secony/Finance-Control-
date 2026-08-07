import { useEffect, useState } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { fmtVal } from '@/lib/finance/logic';
import { cn } from '@/lib/utils';

interface Props {
  uid: string;
  nome?: string;
}

interface Resumo {
  entradas: number;
  qtdEntradas: number;
  saidas: number;
  qtdSaidas: number;
  desde: Date | null;
}

function saudacao(h: number) {
  if (h < 12) return 'Bom dia';
  if (h < 18) return 'Boa tarde';
  return 'Boa noite';
}

function mesmoDia(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear()
    && a.getMonth() === b.getMonth()
    && a.getDate() === b.getDate();
}

function dataLonga(d: Date) {
  return d.toLocaleString('pt-BR', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' });
}

export function BoasVindasModal({ uid, nome = 'Guilherme' }: Props) {
  const [open, setOpen] = useState(false);
  const [resumo, setResumo] = useState<Resumo | null>(null);

  useEffect(() => {
    let cancelado = false;

    (async () => {
      const { data: visita } = await supabase
        .from('visitas')
        .select('ultima_visita')
        .eq('user_id', uid)
        .maybeSingle();

      const agora = new Date();
      const ultima = visita?.ultima_visita ? new Date(visita.ultima_visita) : null;

      // Só mostra na primeira visita do dia (ou na primeiríssima visita).
      if (ultima && mesmoDia(ultima, agora)) return;

      const desde = ultima ?? new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
      const { data: lancs } = await supabase
        .from('lancamentos')
        .select('tipo, valor')
        .eq('user_id', uid)
        .gte('created_at', desde.toISOString());

      const r: Resumo = { entradas: 0, qtdEntradas: 0, saidas: 0, qtdSaidas: 0, desde: ultima };
      (lancs || []).forEach((l: { tipo: string; valor: number | string }) => {
        const v = Number(l.valor) || 0;
        if (l.tipo === 'gasto') { r.saidas += v; r.qtdSaidas += 1; }
        else { r.entradas += v; r.qtdEntradas += 1; }
      });

      if (cancelado) return;
      setResumo(r);
      setOpen(true);

      await supabase
        .from('visitas')
        .upsert({ user_id: uid, ultima_visita: agora.toISOString() }, { onConflict: 'user_id' });
    })();

    return () => { cancelado = true; };
  }, [uid]);

  if (!resumo) return null;

  const semMovimento = resumo.qtdEntradas === 0 && resumo.qtdSaidas === 0;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">
            {saudacao(new Date().getHours())}, {nome} 👋
          </DialogTitle>
        </DialogHeader>

        <p className="text-sm text-muted-foreground">
          {resumo.desde
            ? <>Desde sua última visita em {dataLonga(resumo.desde)}:</>
            : <>Bem-vindo! Este é o resumo do seu dia até agora:</>}
        </p>

        {semMovimento ? (
          <p className="rounded-xl border border-border bg-muted/30 p-4 text-sm">
            Nenhuma movimentação desde sua última visita.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3 rounded-xl border border-border p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-success/15 text-success">
                <ArrowUpRight className="size-4" />
              </span>
              <p className="text-sm">
                Entrou <span className="num font-semibold text-success">{fmtVal(resumo.entradas)}</span>{' '}
                <span className="text-muted-foreground">
                  ({resumo.qtdEntradas} {resumo.qtdEntradas === 1 ? 'lançamento' : 'lançamentos'})
                </span>
              </p>
            </div>
            <div className="flex items-center gap-3 rounded-xl border border-border p-4">
              <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl bg-destructive/15 text-destructive')}>
                <ArrowDownRight className="size-4" />
              </span>
              <p className="text-sm">
                Saiu <span className="num font-semibold text-destructive">{fmtVal(resumo.saidas)}</span>{' '}
                <span className="text-muted-foreground">
                  ({resumo.qtdSaidas} {resumo.qtdSaidas === 1 ? 'lançamento' : 'lançamentos'})
                </span>
              </p>
            </div>
          </div>
        )}

        <Button className="mt-2" onClick={() => setOpen(false)}>Continuar</Button>
      </DialogContent>
    </Dialog>
  );
}
