import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BrandMark } from '@/components/finance/brand-mark';

export const Route = createFileRoute('/reset-password')({
  head: () => ({
    meta: [
      { title: 'Nova senha — Controle Financeiro' },
      { name: 'description', content: 'Defina uma nova senha para sua conta do Controle Financeiro.' },
      { property: 'og:title', content: 'Nova senha — Controle Financeiro' },
      { property: 'og:description', content: 'Defina uma nova senha para sua conta do Controle Financeiro.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const [pronto, setPronto] = useState(false);
  const [senha, setSenha] = useState('');
  const [confirma, setConfirma] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((ev, session) => {
      if (ev === 'PASSWORD_RECOVERY' || session) setPronto(true);
    });
    supabase.auth.getSession().then(({ data }) => { if (data.session) setPronto(true); });
    return () => sub.subscription.unsubscribe();
  }, []);

  async function salvar() {
    setError('');
    if (senha.length < 8) { setError('A senha precisa ter pelo menos 8 caracteres.'); return; }
    if (senha !== confirma) { setError('As senhas não conferem.'); return; }
    setBusy(true);
    const { error: e } = await supabase.auth.updateUser({ password: senha });
    setBusy(false);
    if (e) { setError('Não foi possível alterar a senha. Peça um novo link e tente de novo.'); return; }
    setOk(true);
  }

  return (
    <main className="animate-in fade-in flex min-h-screen items-center justify-center px-4 py-12 duration-300 motion-reduce:animate-none">
      <section className="w-full max-w-sm">
        <div className="rounded-3xl bg-hero px-6 pb-12 pt-7 text-hero-foreground">
          <BrandMark className="mb-5 size-11 text-hero-foreground" />
          <h1 className="font-display text-3xl font-semibold">Nova senha</h1>
          <p className="mt-2 text-sm text-hero-muted">Escolha uma senha com pelo menos 8 caracteres.</p>
        </div>

        <Card className="-mt-6 rounded-3xl p-6">
          {error ? (
            <p role="alert" className="mb-4 rounded-lg border-l-2 border-destructive bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p>
          ) : null}

          {ok ? (
            <div className="flex flex-col gap-4">
              <p role="status" className="rounded-lg border-l-2 border-success bg-success/10 px-3 py-2 text-sm">Senha alterada com sucesso.</p>
              <Button asChild><Link to="/">Ir para o app</Link></Button>
            </div>
          ) : !pronto ? (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-muted-foreground">Abra esta página pelo link enviado ao seu e-mail. Se o link expirou, peça um novo na tela de entrada.</p>
              <Button variant="outline" asChild><Link to="/">Voltar para entrar</Link></Button>
            </div>
          ) : (
            <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); salvar(); }}>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="novaSenha">Nova senha</Label>
                <Input id="novaSenha" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="confSenha">Confirmar senha</Label>
                <Input id="confSenha" type="password" autoComplete="new-password" value={confirma} onChange={(e) => setConfirma(e.target.value)} />
              </div>
              <Button type="submit" className="mt-1 w-full" disabled={busy}>
                {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                Salvar nova senha
              </Button>
            </form>
          )}
        </Card>
      </section>
    </main>
  );
}
