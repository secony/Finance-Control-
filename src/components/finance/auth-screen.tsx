import { useState } from 'react';
import { Gem, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { translateAuthError } from '@/lib/finance/data';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email.trim() || !pass) { setError('Preencha e-mail e senha.'); return; }
    setBusy(true); setError('');
    try {
      const res = mode === 'login'
        ? await supabase.auth.signInWithPassword({ email: email.trim(), password: pass })
        : await supabase.auth.signUp({
            email: email.trim(), password: pass,
            options: { emailRedirectTo: window.location.origin },
          });
      if (res.error) throw res.error;
    } catch (e) {
      const err = e as { message?: string; code?: string };
      setError(translateAuthError(err?.message || String(e), err?.code));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="animate-in fade-in flex min-h-screen items-center justify-center px-4 py-10 duration-300">
      <Card className="w-full max-w-sm p-7">
        <div className="flex flex-col items-center text-center">
          <div className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary/15 text-primary">
            <Gem className="size-6" />
          </div>
          <h1 className="font-display text-xl font-bold">Controle Financeiro</h1>
          <p className="mt-1 text-sm text-muted-foreground">Acesse sua conta para continuar</p>
        </div>

        <Tabs value={mode} onValueChange={(v) => { setMode(v as 'login' | 'register'); setError(''); }} className="mt-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="login">Entrar</TabsTrigger>
            <TabsTrigger value="register">Criar conta</TabsTrigger>
          </TabsList>
        </Tabs>

        {error ? (
          <p className="animate-in fade-in mt-4 rounded-lg bg-destructive/15 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <form
          className="mt-5 flex flex-col gap-4"
          onSubmit={(e) => { e.preventDefault(); submit(); }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="authEmail">E-mail</Label>
            <Input
              id="authEmail" type="email" autoComplete="email" placeholder="seu@email.com"
              value={email} onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="authPass">Senha</Label>
            <Input
              id="authPass" type="password" autoComplete="current-password" placeholder="••••••••"
              value={pass} onChange={(e) => setPass(e.target.value)}
            />
          </div>
          <Button type="submit" className="mt-1 w-full" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {busy ? 'Aguarde…' : mode === 'login' ? 'Entrar' : 'Criar conta'}
          </Button>
        </form>
      </Card>
    </main>
  );
}
