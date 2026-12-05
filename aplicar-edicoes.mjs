// Aplica as edições pequenas nos arquivos existentes. Rode na raiz do repositório:  node aplicar-edicoes.mjs
// Cada arquivo é tudo-ou-nada: se algum trecho não for encontrado, o arquivo não é alterado e o erro diz qual edição fazer à mão.
// Pode ser rodado de novo sem duplicar nada.
import fs from 'node:fs';

const DIALOG_IMPORT = "import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';";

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
      {
        achar: "import { BrandMark } from '@/components/finance/brand-mark';",
        por: "import { BrandMark } from '@/components/finance/brand-mark';\nimport { PageSkeleton } from '@/components/finance/loading-skeleton';",
        jaFeito: 'loading-skeleton',
      },
      {
        achar: '<p className="animate-pulse py-20 text-center text-sm text-muted-foreground">Carregando dados…</p>',
        por: '<PageSkeleton />',
        jaFeito: '<PageSkeleton />',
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
    trocas: [
      {
        achar: 'import {\n  MESES_IDS, MESES_NOMES, CATS_VIEW, CAT_ICONS,',
        por: "import { toast } from 'sonner';\nimport { csvDeLinhas } from './csv';\nimport {\n  MESES_IDS, MESES_NOMES, CATS_VIEW, CAT_ICONS,",
        jaFeito: "from './csv'",
      },
      {
        achar: 'const toCsv = (linhas: string[][]) => linhas.map((l) => l.map((c) => `"${c}"`).join(\';\')).join(\'\\n\');',
        por: 'const toCsv = (linhas: string[][]) => csvDeLinhas(linhas);',
        jaFeito: 'csvDeLinhas(linhas)',
      },
      {
        achar: 'if (w) { w.document.write(html); w.document.close(); }',
        por: "if (w) { w.document.write(html); w.document.close(); } else { toast.error('O navegador bloqueou a janela do relatório. Permita pop-ups para este site e tente de novo.'); }",
        jaFeito: 'bloqueou a janela',
        todas: true,
      },
      { achar: '#7c3aed', por: '#2563eb', jaFeito: '#2563eb', todas: true },
    ],
  },
  {
    arquivo: 'src/lib/finance/logic.ts',
    trocas: [
      {
        achar: "export const fmt = (v: number) => v === 0 ? '—' : 'R$' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });",
        por: "const brl2 = (v: number) => Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });\nconst sinal = (v: number) => (v < 0 && brl2(v) !== '0,00' ? '−' : '');\nexport const fmt = (v: number) => v === 0 ? '—' : sinal(v) + 'R$' + brl2(v);",
        jaFeito: 'const brl2 =',
      },
      {
        achar: "export const fmtVal = (v: number) => 'R$' + v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });",
        por: "export const fmtVal = (v: number) => sinal(v) + 'R$' + brl2(v);",
        jaFeito: 'fmtVal = (v: number) => sinal(v)',
      },
      {
        achar: "    notaMeta: 'o cumprimento da meta de economia',\n    notaGasto: 'o percentual da renda gasto',\n    notaConstancia: 'a constância em bater a meta',\n    notaTendencia: 'o crescimento do patrimônio',\n    notaDiversificacao: 'a diversificação dos gastos',",
        por: "    notaMeta: 'do cumprimento da meta de economia',\n    notaGasto: 'do percentual da renda gasto',\n    notaConstancia: 'da constância em bater a meta',\n    notaTendencia: 'do crescimento do patrimônio',\n    notaDiversificacao: 'da diversificação dos gastos',",
        jaFeito: "notaMeta: 'do cumprimento",
      },
      {
        achar: 'por causa de ${labels[maiorMudanca!]}',
        por: 'por causa ${labels[maiorMudanca!]}',
        jaFeito: 'por causa ${labels[maiorMudanca!]}',
        todas: true,
      },
    ],
  },
  {
    arquivo: 'src/components/finance/boas-vindas-modal.tsx',
    trocas: [
      {
        achar: DIALOG_IMPORT,
        por: "import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';",
        jaFeito: 'DialogDescription, DialogHeader',
      },
      {
        achar: '          </DialogTitle>\n        </DialogHeader>',
        por: '          </DialogTitle>\n          <DialogDescription className="sr-only">Resumo das entradas e saídas desde a sua última visita.</DialogDescription>\n        </DialogHeader>',
        jaFeito: 'sr-only">Resumo das entradas',
      },
    ],
  },
  {
    arquivo: 'src/components/finance/pergunta-bar.tsx',
    trocas: [
      {
        achar: DIALOG_IMPORT,
        por: "import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';",
        jaFeito: 'DialogDescription, DialogHeader',
      },
      {
        achar: '</DialogTitle>\n          </DialogHeader>',
        por: '</DialogTitle>\n            <DialogDescription className="sr-only">Resposta à pergunta feita sobre os seus lançamentos.</DialogDescription>\n          </DialogHeader>',
        jaFeito: 'sr-only">Resposta à pergunta',
      },
    ],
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
  const errosDoArquivo = [];
  const feitasDoArquivo = [];
  for (const t of trocas) {
    if (txt.includes(ajusta(t.jaFeito))) continue;
    const achar = ajusta(t.achar);
    if (!txt.includes(achar)) { errosDoArquivo.push(`${arquivo}: trecho não encontrado -> ${t.achar.split('\n')[0].trim().slice(0, 70)}`); continue; }
    txt = t.todas ? txt.split(achar).join(ajusta(t.por)) : txt.replace(achar, () => ajusta(t.por));
    feitasDoArquivo.push(`${arquivo}: ${t.por.split('\n')[0].trim().slice(0, 60)}`);
  }
  if (errosDoArquivo.length) { erros.push(...errosDoArquivo); continue; }
  if (feitasDoArquivo.length) { fs.writeFileSync(arquivo, txt); aplicadas.push(...feitasDoArquivo); }
}
aplicadas.forEach((a) => console.log('OK  ', a));
erros.forEach((e) => console.error('ERRO', e));
if (erros.length) { console.error('\nArquivos com erro NÃO foram alterados. Faça essas edições à mão (veja o LEIA-ME).'); process.exit(1); }
console.log(aplicadas.length ? '\nEdições aplicadas.' : '\nNada a fazer: tudo já estava aplicado.');
