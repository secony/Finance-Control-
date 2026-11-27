# Lote 1 — Início estilo Mobills (modo escuro)

## 1. Copie os arquivos (mesmos caminhos do repositório)
Novos: `insights.ts`, `insights.test.ts`, `category-icon.tsx`, `rosca-categorias.tsx`, `ritmo-chart.tsx`,
`leitura-do-dia.tsx`, `contas-resumo.tsx`, `bottom-nav.tsx`.
**Substitui** o existente: `src/components/finance/dashboard-view.tsx`.

## 2. Edições em arquivos existentes

### src/styles.css
a) No bloco `@theme inline`, troque os raios:
```
  --radius-sm: 0.375rem;
  --radius-md: 0.5rem;
  --radius-lg: 0.75rem;
  --radius-xl: 1rem;
  --radius-2xl: 1.25rem;
  --radius-3xl: 1.75rem;
```
b) Ainda no `@theme inline`, junto das outras cores, acrescente:
```
  --color-hero: var(--hero);
  --color-hero-foreground: var(--hero-foreground);
  --color-hero-muted: var(--hero-muted);
```
c) Em `:root`, troque `--radius: 0.25rem;` por `--radius: 0.75rem;` e acrescente:
```
  --hero: oklch(0.40 0.15 293);
  --hero-foreground: oklch(0.97 0.012 293);
  --hero-muted: oklch(0.88 0.04 293);
```

### src/routes/_app.tsx
a) Import: `import { BottomNav } from '@/components/finance/bottom-nav';`
b) Troque `<main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">` por
   `<main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-6">`
c) Logo antes de `<LancamentoModal`, acrescente:
```
        <BottomNav
          ano={search.ano}
          mesAtual={new Date().getMonth() + 1}
          onNovo={() => ctx.openNovoLancamento()}
          onMais={() => setNavOpen(true)}
        />
```

### src/routes/_app.index.tsx
Em `<DashboardView ... />` acrescente a prop:
```
      onVerContas={() => navigate({ to: '/contas', search: (p) => ({ ano: p.ano }) })}
```

### src/components/finance/month-view.tsx
A barra inferior já tem o botão "+". Remova o botão flutuante para não duplicar:
apague `import { FloatingAddButton } from './floating-add-button';` e `<FloatingAddButton onClick={onNovoLancamento} />`.
(Depois pode apagar `floating-add-button.tsx` e as classes `.finance-floating-add*` do styles.css.)

### AGENTS.md
Troque a linha do FloatingAddButton por: "A navegação inferior (BottomNav, só no celular) é dona do botão de novo lançamento e respeita a área segura."

## 3. Verifique
`tsc` sem erros e `node --test` / `tsx --test src/lib/finance/insights.test.ts` (10 testes).

## O que foi e não foi validado
Validado no meu ambiente: tipos de todos os arquivos novos, 10 testes da lógica, renderização no servidor do Início
com e sem dados. NÃO validado: aparência real, `Link` do TanStack com o seu routeTree, comportamento no celular,
e a interação com as telas Mês/Anual (continuam no estilo antigo até o Lote 2; os raios novos afetam todas).
