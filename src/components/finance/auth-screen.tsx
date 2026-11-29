import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { translateAuthError } from '@/lib/finance/data';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BrandMark } from './brand-mark';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setError(''); setInfo('');
    if (!email.trim() || (mode === 'login' && !pass)) {
      setError(mode === 'login' ? 'Preencha e-mail e senha.' : 'Informe seu e-mail.');
      return;
    }
    setBusy(true);
    try {
      if (mode === 'login') {
        const res = await supabase.auth.signInWithPassword({ email: email.trim(), password: pass });
        if (res.error) throw res.error;
      } else {
        const res = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (res.error) throw res.error;
        setInfo('Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.');
      }
    } catch (e) {
      const err = e as { message?: string; code?: string };
      setError(translateAuthError(err?.message || String(e), err?.code));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="animate-in fade-in flex min-h-screen items-center justify-center px-4 py-12 duration-300 motion-reduce:animate-none">
      <section className="w-full max-w-sm">
        <div className="rounded-3xl bg-hero px-6 pb-12 pt-7 text-hero-foreground">
          <BrandMark className="mb-5 size-11 text-hero-foreground" />
          <p className="text-sm text-hero-muted">Seu livro-caixa pessoal</p>
          <h1 className="mt-1 font-display text-3xl font-semibold">Controle Financeiro</h1>
          <p className="mt-2 text-sm text-hero-muted">
            {mode === 'login' ? 'Acesse sua conta para continuar.' : 'Enviaremos um link para você criar uma nova senha.'}
          </p>
        </div>

        <Card className="-mt-6 rounded-3xl p-6">
          {error ? (
            <p role="alert" className="animate-in fade-in mb-4 rounded-lg border-l-2 border-destructive bg-destructive/10 px-3 py-2 text-sm text-destructive motion-reduce:animate-none">{error}</p>
          ) : null}
          {info ? (
            <p role="status" className="animate-in fade-in mb-4 rounded-lg border-l-2 border-success bg-success/10 px-3 py-2 text-sm motion-reduce:animate-none">{info}</p>
          ) : null}

          <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); submit(); }}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="authEmail">E-mail</Label>
              <Input id="authEmail" type="email" autoComplete="email" placeholder="seu@email.com"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            {mode === 'login' ? (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="authPass">Senha</Label>
                <Input id="authPass" type="password" autoComplete="current-password" placeholder="••••••••"
                  value={pass} onChange={(e) => setPass(e.target.value)} />
              </div>
            ) : null}
            <Button type="submit" className="mt-1 w-full" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Enviar link'}
            </Button>
            <button type="button"
              className="self-start rounded-sm text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/55"
              onClick={() => { setMode(mode === 'login' ? 'reset' : 'login'); setError(''); setInfo(''); }}>
              {mode === 'login' ? 'Esqueci minha senha' : 'Voltar para entrar'}
            </button>
          </form>
        </Card>
      </section>
    </main>
  );
}
