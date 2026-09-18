# Plano: redesign editorial para finanças pessoais

## Direção criativa

Transformar o app em um **livro-caixa contemporâneo**: escuro, preciso e calmo, com hierarquia editorial, números como protagonistas e informação organizada por ritmo, alinhamento e divisores — não por uma coleção de cartões.

- Referência conceitual: relatório financeiro pessoal bem editado, não painel corporativo.
- Personalidade: sóbria, confiável, íntima e direta; sem aparência de assistente de IA.
- Princípio estrutural: superfícies contínuas e seções abertas. Cartões ficam reservados a objetos realmente independentes, como uma meta ou conta conectada.
- Funcionalidade, cálculos, dados, sincronização, filtros, CRUD, exportações e navegação permanecem intactos.

## Auditoria confirmada

### Padrões sistêmicos

- O roxo atual é muito saturado e ocupa funções demais: ação principal, foco, navegação, gráfico e destaques (`src/styles.css:79, 95-96, 111-116`). Isso faz a interface inteira parecer uma variação de uma única cor.
- O raio-base é `0.75rem`, e a escala cresce até `1.5rem` (`src/styles.css:13-18, 71`). O componente compartilhado de cartão já impõe `rounded-xl` e sombra (`src/components/ui/card.tsx:5-11`), multiplicando a aparência arredondada.
- Nos componentes financeiros há 36 ocorrências de `rounded-xl`, `rounded-2xl` ou `rounded-full`, além dos raios herdados dos componentes compartilhados. Ícones em quadrados arredondados repetem-se na navegação, alertas, listas, vazio, login e splash.
- Há 24 usos de `uppercase` e 31 de classes `tracking-*`. Eles aparecem em navegação, KPIs, tabelas, relatórios, recorrências e modais, criando a mesma micro-hierarquia de template em quase todas as telas.
- O padrão `KpiCard` é repetido dez vezes nas telas mensal e anual, sempre com rótulo pequeno em caixa alta, valor colorido, subtítulo e badge (`kpi-card.tsx:20-40`, `month-view.tsx:134-146`, `annual-view.tsx:79-92`).
- Existem pelo menos 26 usos diretos de `Card` na área financeira. Vários são apenas contêineres de seção, linhas de lista ou grupos de controles e não precisam parecer cartões.
- A busca usa `Sparkles` no botão (`pergunta-bar.tsx:2, 106-109`), chips totalmente arredondados para exemplos (`112-122`) e um ícone grande em bloco arredondado na resposta (`133-145`): três sinais típicos de “AI SaaS”.
- O shell reforça o mesmo padrão: gema roxa em tile, seletor de ano em cápsula e navegação com títulos em caixa alta (`src/routes/index.tsx:91-99, 112-155`; `finance-nav.tsx:39-90`).

### Problemas adicionais encontrados

- **Início:** saudação genérica, insight principal dentro de caixa roxa, três cartões de insight semelhantes e lista recente com tiles de ícone (`dashboard-view.tsx:106-238`). O conteúdo é bom, mas a composição não cria um ponto focal financeiro claro.
- **Mês:** quatro KPIs + três cartões equivalentes + tabela em cartão + lançamentos em cartões (`month-view.tsx:134-218, 220-305, 308-387`). A densidade informacional é válida; o enquadramento repetitivo fragmenta a leitura.
- **Anual:** quatro KPIs, dois cartões de visualização e tabela em cartão (`annual-view.tsx:79-166, 169-236`). O gráfico ainda usa o roxo como série dominante e preenchimento (`103-125`).
- **Metas:** o grid de cartões é justificável por serem objetos independentes, mas todos têm a mesma ênfase, hover roxo, pill percentual e barra roxa (`goals-view.tsx:73-129`). Falta diferença entre concluída, em curso e em risco.
- **Relatórios:** três cartões quase idênticos empilham ações simples que poderiam formar um índice editorial dividido por linhas (`reports-view.tsx:41-110`).
- **Contas:** contas, resultados e transações usam cartão dentro de diálogo e mini-KPIs lado a lado (`contas-view.tsx:170-190, 193-283`). A instituição deveria ser o foco, não o tile roxo genérico.
- **Fixos:** lista de cartões com o mesmo tile arredondado dos lançamentos; títulos “Ativos/Pausados” repetem caixa alta (`recorrentes-view.tsx:84-125, 127-170`).
- **Pendências e avisos:** a função de alerta é correta, mas a caixa colorida + tile arredondado repete a linguagem de cards (`pendentes-categoria.tsx:97-162`; `recorrentes-aviso.tsx:39-54`).
- **Modais:** formulários são consistentes, porém painéis internos arredondados, títulos com tracking e blocos dentro de blocos deixam a interface mais “kit de componentes” que produto autoral (`goal-modal.tsx:64-123`; `meta-mensal-modal.tsx:82-139`; `ajuste-saldo-modal.tsx:74-153`; `boas-vindas-modal.tsx:88-137`).
- **Login, vazio e splash:** repetem o símbolo `Gem`, tile roxo e cantos grandes; o login é um cartão central genérico (`auth-screen.tsx:37-85`; `empty-state.tsx:3-12`; `splash-screen.tsx:3-14`).

## Sistema visual proposto

### Paleta — seis cores-base

| Token conceitual | Hex | OKLCH aproximado | Uso |
|---|---:|---:|---|
| **Carvão** | `#101114` | `oklch(0.17 0.01 270)` | Fundo principal e áreas contínuas |
| **Papel** | `#ECEBE6` | `oklch(0.93 0.01 90)` | Texto principal e números de maior importância |
| **Grafite** | `#25282E` | `oklch(0.27 0.015 265)` | Superfícies elevadas; bordas derivadas com mistura de Papel em baixa opacidade |
| **Violeta-assinatura** | `#8A79D6` | `oklch(0.66 0.13 294)` | Marca, foco, seleção ativa e uma única ação primária por contexto |
| **Verde-crédito** | `#62B58A` | `oklch(0.71 0.12 155)` | Entradas, rendimentos, economia positiva e conclusão |
| **Vermelho-débito** | `#D76E73` | `oklch(0.66 0.16 22)` | Saídas, estouro e ações destrutivas |

- O amarelo de atenção será derivado como token funcional discreto, `oklch(0.76 0.11 82)`, sem entrar na identidade principal.
- O roxo **aparece** no foco, item ativo, CTA principal, marca e destaques excepcionais.
- O roxo **não aparece** em saldo, todo número importante, fundos de seção, todos os gráficos, todos os ícones, hover de todos os cartões ou barras de progresso genéricas.
- Gráficos passam a usar Papel/Grafite para estrutura, verde/vermelho para fluxo financeiro e uma série violeta apenas quando for necessário distinguir projeção ou seleção.
- Categorias mantêm distinção cromática, mas com cromas reduzidos para não disputar com os estados financeiros.

### Tipografia

- **Space Grotesk:** números financeiros, títulos de página e títulos curtos. Usar pesos 500/600; peso 700 apenas em saldo principal ou total final.
- **Inter:** navegação, textos explicativos, formulários, tabelas e ações. Usar 400 para leitura, 500 para controles e 600 para ênfase pontual.
- Escala proposta: 12 px metadado; 14 px interface; 16 px corpo destacado; 20/24 px seção; 30/36 px título; 44/52 px saldo principal conforme viewport.
- Números continuam tabulares. Letter spacing volta a `0`; remover `tracking-tight`, `tracking-wider` e caixa alta decorativa.
- Títulos de seção passam a frase normal, peso 600, acompanhados por divisores ou contexto — não eyebrow labels.

### Cantos, linhas e profundidade

- Escala: **2 px** para itens densos/tabelas; **4 px** padrão; **6 px** para controles e cartões legítimos; **8 px** apenas para diálogos e superfícies grandes.
- `9999 px` apenas onde a forma circular tem função: switch, ponto de status, avatar e trilha de progresso. Não usar em chips, badges textuais ou grupos segmentados.
- Remover sombras de cartões comuns. Hierarquia por fundo, linha de 1 px e espaçamento; sombra apenas em diálogos, menus e elementos sobrepostos.
- Ícones geralmente ficam sem tile. Quando houver fundo funcional — alerta ou categoria — usar quadrado de 4 px e menor contraste.

### Movimento

- Preservar `Reveal`, mas reduzir o deslocamento e usar 240–320 ms. O movimento organiza a entrada, não chama atenção para cada cartão.
- Manter feedback de carregamento e transições de progresso; respeitar redução de movimento.

## Novo conceito da tela Início

Composição própria em três atos, sem grade de quatro KPIs:

```text
SETEMBRO 2026                         ações discretas

Saldo disponível
R$ 00.000,00                         variação vs. agosto
────────────────────────────────────────────────────
Entradas R$ ...        Saídas R$ ...        Economia R$ ...

Ritmo de gastos                     Distribuição do mês
barra comparativa ampla             categorias em barras horizontais
meta e dias restantes               valor + percentual, sem donut

Pendências / fixos (quando houver)
────────────────────────────────────────────────────
Movimentos recentes                 Perguntar às suas finanças
lista editorial                     campo integrado e exemplos em texto
```

- Substituir “Bom dia, Guilherme 👋” por `Setembro 2026` e um título financeiro factual.
- Saldo é o maior elemento da página em Space Grotesk; entradas, saídas e economia formam uma linha comparativa, não três cards.
- O principal insight vira texto editorial ao lado da variação do saldo, sem caixa roxa.
- Gastos por categoria entram já na Início como barras horizontais compactas, ordenadas por valor, com as principais categorias e acesso ao mês completo.
- Pendências de categoria e recorrentes permanecem visíveis e acionáveis, mas como faixas de tarefa com borda lateral de alerta, não cartões coloridos.
- Movimentos recentes viram linhas com data, descrição/categoria e valor alinhado; ícones só quando agregam significado.
- PerguntaBar fica como ferramenta secundária integrada. Trocar `Sparkles` por `Search` ou seta de envio, usar botão neutro/ícone, remover chips-pill e mostrar exemplos como sugestões textuais separadas por divisores.
- No celular, a ordem é saldo → fluxo → ritmo/categorias → pendências → movimentos → busca; o botão flutuante de novo lançamento continua acessível, com raio menor.

## Mudanças por tela

### Estrutura geral e navegação
- **Muda:** marca própria baseada no símbolo financeiro existente, sidebar mais estreita e plana, seleção ativa por filete violeta + contraste de texto, títulos de grupo em frase normal, seletor de ano sem cápsula, topbar mais silenciosa.
- **Fica:** destinos, troca de ano, menu móvel, logout, estado dos meses e navegação atual.

### Início
- **Muda:** composição em três atos descrita acima; saldo e fluxo substituem saudação e cartões de insight; categorias ganham leitura imediata; busca perde sinais visuais de IA.
- **Fica:** perguntas em linguagem natural e popup de resposta, classificação pendente, recorrentes, reconciliação, últimos lançamentos e novo lançamento.

### Detalhe do mês
- **Muda:** remover grade de KPIs e reorganizar em cabeçalho de saldo + faixa de fluxo; Meta, Score e Previsões viram uma seção contínua em três colunas com divisores. A tabela de categorias fica em superfície plana; lançamentos viram linhas, não cards. Filtro segmentado fica retangular e discreto.
- **Fica:** cálculos, score, previsões, orçamento por categoria, filtros Todos/Saídas/Entradas, contadores, edição/exclusão, CSV/PDF e recorrentes.

### Resumo anual
- **Muda:** total anual como abertura editorial; entradas/gastos/economia em linha comparativa; gráfico sem preenchimento roxo dominante; categorias e tabela usam bordas e alinhamento em vez de cartões. Mobile mantém os meses, mas como linhas expansivas/lista, não cards aninhados.
- **Fica:** todos os totais, evolução de saldo, categorias, tabela mensal, metas, navegação para o mês e exportação CSV.

### Metas e objetivos
- **Muda:** manter unidades individuais, porém com cards de 6 px, sem hover roxo e sem pills; progresso, falta e prazo ganham hierarquia editorial. Estado concluído usa verde, em risco usa alerta; violeta apenas em ação/seleção.
- **Fica:** criar, editar, excluir, saldo automático, valor manual, prazo e projeção de meses.

### Fixos
- **Muda:** lista tabular/editorial com divisores, status textual discreto e ações alinhadas; separar ativos e pausados por títulos normais.
- **Fica:** criar, editar, pausar, reativar, excluir e confirmação mensal.

### Relatórios
- **Muda:** substituir três cartões idênticos por índice de ações em seções abertas: mensal, anual e conferência de saldo. Downloads ficam alinhados como ações utilitárias, e o histórico vira tabela compacta.
- **Fica:** seleção de mês, CSV/PDF mensal e anual, reconciliação e histórico de ajustes.

### Contas conectadas
- **Muda:** lista com instituição em destaque, estado/última sincronização na mesma linha e ações secundárias; resumo pós-sincronização usa balanço textual e lista, sem mini-cards internos.
- **Fica:** adicionar/remover conta, sincronizar, loading, erros, contagens e totais importados.

### Modais
- **Muda:** raio máximo de 8 px, hierarquia mais tipográfica, agrupamentos por divisores e espaço; retirar caixas internas desnecessárias. Ações secundárias ficam neutras e destrutivas permanecem vermelhas. Boas-vindas adota o mesmo tom de relatório da Início e remove emoji.
- **Fica:** todos os campos, validações, selects, tabs, switches, confirmações e fluxos de salvar/excluir.

### Login, splash e estados vazios
- **Muda:** retirar `Gem` e tile roxo genérico; usar assinatura visual financeira mais sóbria. Login deixa de ser um cartão flutuante e vira composição central simples. Estados vazios usam ícone linear sem bloco decorativo.
- **Fica:** autenticação, cadastro, mensagens de erro, loading e textos funcionais.

## Sequência de implementação após aprovação

1. Consolidar tokens de cor, tipografia, raio, borda, sombra e movimento no sistema global.
2. Atualizar os componentes compartilhados — Button, Card, Input, Select, Tabs, Toggle, Dialog e Progress — para que a nova linguagem se propague com consistência.
3. Redesenhar shell, navegação, splash, login e estados vazios.
4. Construir a nova composição da Início e adaptar busca, alertas, pendências e movimentos.
5. Refatorar Mês e Anual, priorizando hierarquia numérica, tabelas e gráficos.
6. Refatorar Metas, Fixos, Relatórios e Contas.
7. Harmonizar todos os modais e estados de confirmação/erro/carregamento.
8. Validar desktop e celular, temas/tokens, contraste, textos sem corte, foco por teclado, redução de movimento e todos os fluxos existentes.

## Critérios de aceite

- Nenhuma tela principal depende de uma grade repetitiva de KPIs para estabelecer hierarquia.
- Roxo aparece como assinatura pontual, nunca como cor financeira positiva/negativa ou preenchimento padrão de todas as visualizações.
- Nenhum título de seção decorativo usa caixa alta ou tracking artificial.
- Cantos acima de 8 px ficam restritos a formas funcionalmente circulares.
- Todos os dados, cálculos, filtros, sincronizações, CRUDs e exportações continuam funcionando.
- A composição se mantém legível e sem sobreposição em desktop e celular.
- A verificação final inclui checagem de tipos e testes visuais dos principais fluxos.