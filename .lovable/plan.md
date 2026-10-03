# Plano: paridade de entradas, barras e score

## Implementação

1. **Paridade de entradas**
   - Exibir `Receitas … · Rendimentos …` abaixo do total de Entradas na Início e no Anual.
   - Manter a linha oculta no celular, igual ao comportamento atual da tela Mês.

2. **Barras com cantos discretos**
   - Trocar `rounded-full` por `rounded-sm` no componente compartilhado de progresso e no componente de progresso da biblioteca visual.
   - Aplicar o mesmo raio às barras inline de ritmo e categorias em Início, Mês e Anual, preservando cores, percentuais e animações.

3. **Composição do score financeiro**
   - Remover o adjetivo de julgamento e manter apenas o número `/100` e a explicação existente.
   - Substituir a barra total por cinco linhas: Meta, Gasto, Constância, Tendência e Diversificação.
   - Calcular somente a apresentação percentual de cada linha sobre seu peso máximo; a matemática de `calcularScore`, `explicarScore` e previsões permanece intacta.

## Validação

- Rodar a checagem de tipos.
- Validar Início, Mês e Anual em desktop e celular, observando cortes, barras e ausência de erros.
