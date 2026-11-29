// Aplica as edições pequenas nos arquivos existentes. Rode na raiz do repositório:  node aplicar-edicoes.mjs
// Não grava nada se algum trecho não for encontrado, e pode ser rodado de novo sem duplicar.
import fs from 'node:fs';

const edicoes = [
  {
    arquivo: 'src/routes/_app.tsx',
    trocas: [
      {
        achar: "import { FinanceContext, mesFromParam, type FinanceCtx } from '@/components/finance/finance-context';",
        por: "import { FinanceContext, mesFromParam, type FinanceCtx } from '@/components/finance/finance-context';\nimport { BottomNav } from '@/components/finance/bottom-nav';",
        jaFeito: "import { BottomNav } from '@/components/finance/bottom-nav';",
      },
      {
        achar: '<main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">',
        por: '<main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-6">',
        jaFeito: 'px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-6',
      },
      {
        achar: '        <LancamentoModal\n          open={lancOpen}',
        por: '        <BottomNav\n          ano={search.ano}\n          mesAtual={new Date().getMonth() + 1}\n          onNovo={() => ctx.openNovoLancamento()}\n          onMais={() => setNavOpen(true)}\n        />\n        <LancamentoModal\n          open={lancOpen}',
        jaFeito: '<BottomNav',
      },
    ],
  },
  {
    arquivo: 'src/routes/_app.index.tsx',
    trocas: [
      {
        achar: '      onChanged={f.reload}\n    />',
        por: "      onVerContas={() => navigate({ to: '/contas', search: (p) => ({ ano: p.ano }) })}\n      onChanged={f.reload}\n    />",
        jaFeito: 'onVerContas=',
      },
    ],
  },
  {
    arquivo: 'src/lib/finance/export.ts',
    trocas: [{ achar: '#7c3aed', por: '#2563eb', todas: true, jaFeito: '#2563eb' }],
  },
  {
    arquivo: 'AGENTS.md',
    trocas: [
      {
        achar: '- Início and Mês share FloatingAddButton for scroll-direction visibility and safe-area positioning, so mobile behavior remains consistent.',
        por: '- BottomNav (mobile only) owns the new-entry button and respects the safe area; Início and Mês no longer render a floating button.',
        jaFeito: 'BottomNav (mobile only)',
      },
    ],
  },
];

const aplicadas = [];
const erros = [];
for (const { arquivo, trocas } of edicoes) {
  if (!fs.existsSync(arquivo)) { erros.push(`${arquivo}: arquivo não encontrado (rode na raiz do repositório)`); continue; }
  let txt = fs.readFileSync(arquivo, 'utf8');
  const nl = txt.includes('\r\n') ? '\r\n' : '\n';
  const ajusta = (s) => s.replace(/\n/g, nl);
  for (const t of trocas) {
    if (txt.includes(t.jaFeito)) continue;
    const achar = ajusta(t.achar);
    if (!txt.includes(achar)) { erros.push(`${arquivo}: trecho não encontrado -> ${t.achar.split('\n')[0].trim().slice(0, 70)}`); continue; }
    txt = t.todas ? txt.split(achar).join(ajusta(t.por)) : txt.replace(achar, () => ajusta(t.por));
    aplicadas.push(`${arquivo}: ${t.por.split('\n')[0].trim().slice(0, 60)}`);
  }
  if (!erros.some((e) => e.startsWith(arquivo))) fs.writeFileSync(arquivo, txt);
}
aplicadas.forEach((a) => console.log('OK  ', a));
erros.forEach((e) => console.error('ERRO', e));
if (erros.length) { console.error('\nArquivos com erro NÃO foram alterados. Faça essas edições à mão (veja o LEIA-ME).'); process.exit(1); }
console.log(aplicadas.length ? '\nEdições aplicadas.' : '\nNada a fazer: tudo já estava aplicado.');
