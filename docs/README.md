# Documentação do Projeto — Vidraçaria (Demo Comercial) V1

Sistema web offline-first para gestão de vidraçaria com **Orçamento**, **PDV**, **Estoque** e **Financeiro**, operando sem login e com persistência local em `localStorage` (`vidracaria_demo_v1:*`).

## Arquitetura e Módulos

- **`src/domain/`** — Contratos e regras puras de negócio em centavos inteiros:
  - `types.ts`: Entidades de domínio (`Quote`, `Sale`, `StockItem`, `CashFlowEntry`, `Catalog`) e `DomainValidationError`.
  - `quoteCalculator.ts`: Cálculo determinístico de área real (`mm` → `m²`), área mínima cobrável, arredondamento em centavos e expansão de itens para venda (`buildSaleItemsFromQuote`).
  - `formatters.ts`: Formatação/parsing `R$` (`tabular-nums`), `m²` e data/hora `pt-BR`.
- **`src/data/demoSeed.ts`** — Catálogo de vidros/ferragens e dados fictícios iniciais para demonstração.
- **`src/services/api.ts`** — Camada assíncrona mockada sobre `localStorage` (com fallback em memória, recuperação de JSON corrompido e `resetDemoData()`).
- **`src/components/`** e **`src/pages/`** — Interface de alto contraste P&B (`docs/design.md`) com prévia SVG proporcional e fluxo integrado `Orçamento → PDV → Estoque → Financeiro`.

## Comandos

```bash
npm install      # instala dependências
npm run dev      # servidor local de desenvolvimento
npm test         # executa a suíte Vitest (vitest run)
npm run build    # verifica TypeScript (tsc) e gera dist/ com PWA (vite build)
```

## Deploy na Vercel

O arquivo `vercel.json` configura o build Vite (`dist/`), rewrite SPA para `/index.html` e headers adequados para `sw.js` e `manifest.webmanifest`. Basta conectar o repositório na Vercel sem variáveis de ambiente obrigatórias.

## Memória e Processo

- Especificação e critérios: `docs/arkhe/specs/001-vidracaria-v1.md`
- Design system: `docs/design.md`
- Decisões técnicas: `docs/arkhe/decisions.md`
- Estado e tarefas Arkhe: `docs/arkhe/state.md` e `docs/arkhe/tasks/`
