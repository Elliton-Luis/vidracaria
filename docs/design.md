# Design System — Vidraçaria (Demo Comercial) V1

- **Data:** 2026-12-14
- **Tarefas vinculadas:** `ARK-002`, `ARK-003-02`
- **Referências:** `docs/arkhe/decisions.md` (`ADR-003`), `docs/arkhe/specs/001-vidracaria-v1.md`

> **Transparência de Origem:** A paleta preto e branco de alto contraste, uso restrito de cores apenas para rápida identificação de alertas/status, simplicidade sem excesso de botões e faixa de demonstração são **requisitos explícitos do usuário**. Valores exatos de tokens hex, escala tipográfica, espaçamentos e breakpoints são **inferências do agente**.

---

## 1. Direção Visual

Interface utilitária de balcão e oficina: fundo branco puro, tipografia preta nítida, bordas secas de `1px` e hierarquia construída por contraste, peso tipográfico e alinhamento tabular — nunca por gradientes, sombras pesadas ou excesso de botões. Cores cromáticas aparecem exclusivamente em badges e alertas operacionais (estoque baixo, saldo negativo, status de orçamento) para leitura instantânea.

---

## 2. Tokens de Cor (WCAG AA)

Todos os pares texto/fundo atendem no mínimo **4,5:1** (texto normal) e **3:1** (texto grande / ícones de borda).

| Token | Valor | Uso | Contraste com `--bg-canvas` (`#FFFFFF`) |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#FFFFFF` | Fundo principal da página | — |
| `--bg-surface` | `#F5F5F5` | Cards, cabeçalhos de tabela, faixa demo | — |
| `--bg-inverse` | `#0A0A0A` | Botão primário, aba ativa, destaque | — |
| `--text-primary` | `#0A0A0A` | Textos principais, títulos, valores | `19.8:1` (AAA) |
| `--text-secondary` | `#525252` | Rótulos auxiliares, metadados | `7.7:1` (AAA) |
| `--text-inverse` | `#FFFFFF` | Texto sobre `--bg-inverse` | `19.8:1` (sobre `#0A0A0A`) |
| `--border-subtle` | `#D4D4D4` | Divisores de tabela e cards | — |
| `--border-strong` | `#0A0A0A` | Inputs focados, moldura da prévia SVG | — |
| `--status-danger` | `#B91C1C` | Estoque zerado, saldo negativo, erro | `6.4:1` (AA+) |
| `--status-danger-bg` | `#FEF2F2` | Fundo de alerta crítico (com `--status-danger`) | `5.8:1` |
| `--status-warning` | `#92400E` | Estoque abaixo do mínimo | `7.1:1` (AAA) |
| `--status-warning-bg` | `#FFFBEB` | Fundo de alerta de atenção | `6.8:1` |
| `--status-success` | `#166534` | Orçamento aprovado, venda concluída, entrada | `7.1:1` (AAA) |
| `--status-success-bg` | `#F0FDF4` | Fundo de badge de sucesso | `6.7:1` |
| `--status-info` | `#1E40AF` | Orçamento convertido, informação neutra | `8.7:1` (AAA) |

---

## 3. Tipografia

- **Família principal (sem fontes externas — `ADR-002`):** `system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`
- **Família monoespaçada (códigos `ORC-0001`, medidas, valores):** `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
- **Números:** `font-variant-numeric: tabular-nums` obrigatório em preços, dimensões, quantidades e totais.
- **Escala fixa:**
  - `12px` (`0.75rem`) — Badges, legendas de cota, notas auxiliares (peso `500`–`600`)
  - `14px` (`0.875rem`) — Rótulos de formulário, células de tabela, corpo denso (peso `400`–`500`)
  - `16px` (`1rem`) — Corpo padrão e inputs (peso `400`–`600`; evita zoom automático no iOS)
  - `20px` (`1.25rem`) — Subtítulos de seção e cards de resumo (peso `600`)
  - `24px` (`1.5rem`) — Título de módulo e total do orçamento/PDV (peso `700`)
  - `32px` (`2rem`) — Valor total de destaque no resumo financeiro/PDV (peso `700`)

---

## 4. Espaçamento e Forma

- **Escala de espaçamento:** `4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`
- **Raios (`border-radius`):** `0px` (divisores/tabelas), `4px` (inputs, botões, badges), `6px` (cards/modais)
- **Sombras:** `none` na V1 (hierarquia por borda `1px solid var(--border-subtle)` e contraste de superfície)

---

## 5. Componentes Base e Estados

1. **Faixa de Demonstração (Topo global):**
   - Altura compacta (`36px`–`40px`), fundo `--bg-surface`, borda inferior `--border-subtle`.
   - Texto curto: `Modo Demonstração — dados fictícios salvos localmente` + botão secundário `Restaurar Demo`.
2. **Botões (`button`):**
   - **Primário:** fundo `--bg-inverse`, texto `--text-inverse`. Hover: `#262626`.
   - **Secundário:** fundo `--bg-canvas`, borda `1px solid --border-strong`, texto `--text-primary`. Hover: `--bg-surface`.
   - **Perigo (ex.: Estorno/Saída crítica):** borda e texto `--status-danger`, fundo `--bg-canvas`.
   - **Estados obrigatórios:** `normal`, `hover`, `focus-visible` (`outline: 2px solid #0A0A0A; outline-offset: 2px`), `disabled` (`opacity: 0.45; cursor: not-allowed`), `loading` (texto explícito ex.: `Salvando...`).
3. **Campos de Formulário (`input`, `select`):**
   - Altura mínima `40px` (`44px` em mobile), borda `1px solid --border-subtle`, fundo `--bg-canvas`.
   - **Foco:** borda `--border-strong` + `outline: 2px solid #0A0A0A`.
   - **Erro:** borda `--status-danger` + mensagem textual abaixo em `--status-danger` (nunca só cor).
   - **Desabilitado:** fundo `--bg-surface`, texto `--text-secondary`.
4. **Cards e Resumos:**
   - Fundo `--bg-canvas` ou `--bg-surface`, borda `1px solid --border-subtle`, padding `16px`.
5. **Listas / Tabelas:**
   - Cabeçalho em `--bg-surface`, linhas separadas por `1px solid --border-subtle`.
   - **Estado vazio:** mensagem objetiva + ação primária direta (ex.: `Nenhum orçamento salvo. Criar primeiro orçamento`).
6. **Pré-visualização SVG da Montagem (Orçamento — desejável):**
   - Retângulo proporcional às medidas `(widthMm x heightMm)` em traço `#0A0A0A` sobre `#FFFFFF`, com cotas em `mm` e indicação visual simples do preset (`chapa`, `janela`, `porta`, `box`, `espelho`).

---

## 6. Layout e Navegação dos 4 Módulos

- **Largura máxima:** `1120px` centralizada (`padding: 16px` mobile, `24px` desktop).
- **Breakpoints (mobile-first):**
  - `< 768px` (mobile): coluna única, barra de abas superior horizontal com 4 itens (`Orçamento`, `PDV`, `Estoque`, `Financeiro`), tabelas convertidas em cards empilhados ou rolagem horizontal contida.
  - `>= 768px` (tablet/desktop): grade 2 colunas no **Orçamento** (formulário de montagem à esquerda + resumo/prévia fixa à direita) e no **PDV** (itens à esquerda + fechamento/pagamento à direita).
- **Layout dos 4 módulos:**
  1. **Orçamento:** Seletor de cliente + montagem (preset, vidro/espessura, largura/altura mm, quantidade, ferragens) à esquerda; prévia SVG + detalhamento de área/vidro/ferragens + total + botões `Salvar Orçamento` e `Enviar para PDV` à direita; lista de orçamentos salvos abaixo.
  2. **PDV:** Busca/seleção rápida de orçamento aprovado/rascunho ou adição direta de item; toggle `Dar baixa automática no estoque` (padrão ligado); forma de pagamento (`Dinheiro`, `PIX`, `Débito`, `Crédito`), desconto e botão `Finalizar Venda`.
  3. **Estoque:** Filtro simples (`Todos`, `Baixo/Zerado`) + tabela de itens com SKU, categoria, quantidade atual, mínimo, badge de status (`OK`, `Baixo`, `Zerado`) e ação inline `+ / -` para ajuste manual.
  4. **Financeiro:** 3 cards no topo (`Entradas`, `Saídas`, `Saldo Atual`), formulário compacto de lançamento manual (`Entrada`/`Saída`, descrição, valor) e extrato cronológico abaixo.

---

## 7. Acessibilidade

- Todo `input` e `select` possui `<label>` explícito associado por `htmlFor`/`id` (nunca depender só de `placeholder`).
- Foco de teclado sempre visível (`:focus-visible`) em botões, abas, links e campos.
- Navegação entre os 4 módulos via `<nav>` com `aria-current="page"` na aba ativa.
- Status críticos (estoque baixo/zerado, saldo negativo, erro de validação) combinam **cor semântica + texto/rótulo explícito** (nunca apenas cor).
