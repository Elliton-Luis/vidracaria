import { calculatePricePerM2FromSheet, calculateQuote } from '../domain/quoteCalculator';
import {
  CashFlowEntry,
  Catalog,
  Quote,
  QuoteItemInput,
  Sale,
  StockItem,
} from '../domain/types';

export const DEMO_CATALOG: Catalog = {
  glasses: [
    {
      id: 'glass-temp-incolor-8',
      name: 'Temperado Incolor',
      thicknessMm: 8,
      sheetPriceCents: 78_000,
      pricePerM2Cents: calculatePricePerM2FromSheet(78_000),
      minAreaM2: 0.25,
      stockItemId: 'stock-chapa-incolor-8',
    },
    {
      id: 'glass-temp-fume-8',
      name: 'Temperado Fumê',
      thicknessMm: 8,
      sheetPriceCents: 93_000,
      pricePerM2Cents: calculatePricePerM2FromSheet(93_000),
      minAreaM2: 0.25,
      stockItemId: 'stock-chapa-fume-8',
    },
    {
      id: 'glass-temp-verde-10',
      name: 'Temperado Verde',
      thicknessMm: 10,
      sheetPriceCents: 114_000,
      pricePerM2Cents: calculatePricePerM2FromSheet(114_000),
      minAreaM2: 0.25,
      stockItemId: 'stock-chapa-verde-10',
    },
    {
      id: 'glass-comum-incolor-4',
      name: 'Comum Incolor',
      thicknessMm: 4,
      sheetPriceCents: 42_000,
      pricePerM2Cents: calculatePricePerM2FromSheet(42_000),
      minAreaM2: 0.25,
      stockItemId: 'stock-chapa-comum-4',
    },
    {
      id: 'glass-espelho-prata-4',
      name: 'Espelho Prata',
      thicknessMm: 4,
      sheetPriceCents: 87_000,
      pricePerM2Cents: calculatePricePerM2FromSheet(87_000),
      minAreaM2: 0.25,
      stockItemId: 'stock-chapa-espelho-4',
    },
    {
      id: 'glass-laminado-10',
      name: 'Laminado Incolor',
      thicknessMm: 10,
      sheetPriceCents: 132_000,
      pricePerM2Cents: calculatePricePerM2FromSheet(132_000),
      minAreaM2: 0.25,
      stockItemId: 'stock-chapa-lam-10',
    },
  ],
  hardware: [
    {
      id: 'hw-kit-box',
      name: 'Kit Ferragem Box Padrão',
      unit: 'kit',
      unitPriceCents: 18_500,
      stockItemId: 'stock-hw-kit-box',
    },
    {
      id: 'hw-kit-porta',
      name: 'Kit Ferragem Porta Pivotante',
      unit: 'kit',
      unitPriceCents: 29_000,
      stockItemId: 'stock-hw-kit-porta',
    },
    {
      id: 'hw-puxador-inox',
      name: 'Puxador Tubular Inox 40cm',
      unit: 'un',
      unitPriceCents: 12_000,
      stockItemId: 'stock-hw-puxador',
    },
    {
      id: 'hw-trinco-janela',
      name: 'Trinco Bate-Fecha Janela',
      unit: 'un',
      unitPriceCents: 4_500,
      stockItemId: 'stock-hw-trinco',
    },
    {
      id: 'hw-perfil-aluminio',
      name: 'Perfil U Alumínio Branco',
      unit: 'm',
      unitPriceCents: 2_800,
      stockItemId: 'stock-acc-perfil',
    },
    {
      id: 'hw-silicone',
      name: 'Silicone Neutro Incolor',
      unit: 'un',
      unitPriceCents: 3_200,
      stockItemId: 'stock-acc-silicone',
    },
  ],
};

export function createDemoStockSeed(): StockItem[] {
  const now = '2026-12-14T09:00:00-03:00';
  return [
    {
      id: 'stock-chapa-incolor-8',
      sku: 'CHP-TMP-08-INC',
      name: 'Chapa Temperado Incolor 8mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 42.5,
      minQuantity: 10,
      updatedAt: now,
    },
    {
      id: 'stock-chapa-fume-8',
      sku: 'CHP-TMP-08-FUM',
      name: 'Chapa Temperado Fumê 8mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 18.0,
      minQuantity: 8,
      updatedAt: now,
    },
    {
      id: 'stock-chapa-verde-10',
      sku: 'CHP-TMP-10-VRD',
      name: 'Chapa Temperado Verde 10mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 12.0,
      minQuantity: 6,
      updatedAt: now,
    },
    {
      id: 'stock-chapa-comum-4',
      sku: 'CHP-COM-04-INC',
      name: 'Chapa Comum Incolor 4mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 30.0,
      minQuantity: 10,
      updatedAt: now,
    },
    {
      id: 'stock-chapa-espelho-4',
      sku: 'CHP-ESP-04-PRT',
      name: 'Chapa Espelho Prata 4mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 15.0,
      minQuantity: 5,
      updatedAt: now,
    },
    {
      id: 'stock-chapa-lam-10',
      sku: 'CHP-LAM-10-INC',
      name: 'Chapa Laminado Incolor 10mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 9.0,
      minQuantity: 5,
      updatedAt: now,
    },
    {
      id: 'stock-hw-kit-box',
      sku: 'FRG-KIT-BOX',
      name: 'Kit Ferragem Box Padrão',
      category: 'ferragem',
      unit: 'kit',
      quantity: 8,
      minQuantity: 3,
      updatedAt: now,
    },
    {
      id: 'stock-hw-kit-porta',
      sku: 'FRG-KIT-PRT',
      name: 'Kit Ferragem Porta Pivotante',
      category: 'ferragem',
      unit: 'kit',
      quantity: 5,
      minQuantity: 2,
      updatedAt: now,
    },
    {
      id: 'stock-hw-puxador',
      sku: 'FRG-PUX-40',
      name: 'Puxador Tubular Inox 40cm',
      category: 'ferragem',
      unit: 'un',
      quantity: 12,
      minQuantity: 4,
      updatedAt: now,
    },
    {
      id: 'stock-hw-trinco',
      sku: 'FRG-TRN-JAN',
      name: 'Trinco Bate-Fecha Janela',
      category: 'ferragem',
      unit: 'un',
      quantity: 16,
      minQuantity: 5,
      updatedAt: now,
    },
    {
      id: 'stock-acc-perfil',
      sku: 'ACC-PRF-U-BRC',
      name: 'Perfil U Alumínio Branco',
      category: 'acessorio',
      unit: 'm',
      quantity: 36,
      minQuantity: 12,
      updatedAt: now,
    },
    {
      id: 'stock-acc-silicone',
      sku: 'ACC-SIL-NEU',
      name: 'Silicone Neutro Incolor',
      category: 'acessorio',
      unit: 'un',
      quantity: 3,
      minQuantity: 5,
      updatedAt: now,
    },
  ];
}

export function createDemoQuotesSeed(): Quote[] {
  const quote1Items: QuoteItemInput[] = [
    {
      id: 'q1-item-1',
      preset: 'box',
      glassId: 'glass-temp-incolor-8',
      widthMm: 1400,
      heightMm: 1900,
      quantity: 1,
      hardware: [
        { hardwareId: 'hw-kit-box', quantity: 1 },
        { hardwareId: 'hw-silicone', quantity: 1 },
      ],
    },
  ];
  const calc1 = calculateQuote({ items: quote1Items, discountCents: 0 }, DEMO_CATALOG);

  const quote2Items: QuoteItemInput[] = [
    {
      id: 'q2-item-1',
      preset: 'janela',
      glassId: 'glass-temp-fume-8',
      widthMm: 1500,
      heightMm: 1200,
      quantity: 2,
      hardware: [{ hardwareId: 'hw-trinco-janela', quantity: 1 }],
    },
    {
      id: 'q2-item-2',
      preset: 'espelho',
      glassId: 'glass-espelho-prata-4',
      widthMm: 800,
      heightMm: 1000,
      quantity: 1,
      hardware: [],
    },
  ];
  const calc2 = calculateQuote({ items: quote2Items, discountCents: 5_000 }, DEMO_CATALOG);

  return [
    {
      id: 'quote-demo-1',
      code: 'ORC-0001',
      customerName: 'Construtora Horizonte Ltda',
      items: quote1Items,
      calculatedItems: calc1.calculatedItems,
      subtotalCents: calc1.subtotalCents,
      discountCents: calc1.discountCents,
      totalCents: calc1.totalCents,
      status: 'aprovado',
      createdAt: '2026-12-14T10:15:00-03:00',
    },
    {
      id: 'quote-demo-2',
      code: 'ORC-0002',
      customerName: 'Mariana Almeida',
      items: quote2Items,
      calculatedItems: calc2.calculatedItems,
      subtotalCents: calc2.subtotalCents,
      discountCents: calc2.discountCents,
      totalCents: calc2.totalCents,
      status: 'rascunho',
      createdAt: '2026-12-14T11:30:00-03:00',
    },
  ];
}

export function createDemoSalesSeed(): Sale[] {
  return [
    {
      id: 'sale-demo-1',
      code: 'VND-0001',
      customerName: 'Carlos Eduardo Souza',
      items: [
        {
          description: 'Espelho Prata 4mm (1200x800mm)',
          quantity: 1,
          unitPriceCents: 27_840,
          totalCents: 27_840,
          stockItemId: 'stock-chapa-espelho-4',
          stockUnitsToDeduct: 0.96,
        },
        {
          description: 'Silicone Neutro Incolor',
          quantity: 1,
          unitPriceCents: 3_200,
          totalCents: 3_200,
          stockItemId: 'stock-acc-silicone',
          stockUnitsToDeduct: 1,
        },
      ],
      discountCents: 0,
      totalCents: 31_040,
      paymentMethod: 'pix',
      autoDeductStock: true,
      createdAt: '2026-12-14T09:45:00-03:00',
    },
  ];
}

export function createDemoCashFlowSeed(): CashFlowEntry[] {
  return [
    {
      id: 'cf-demo-1',
      type: 'entrada',
      category: 'Venda PDV',
      description: 'Venda VND-0001 — Carlos Eduardo Souza',
      amountCents: 31_040,
      saleId: 'sale-demo-1',
      createdAt: '2026-12-14T09:45:00-03:00',
    },
    {
      id: 'cf-demo-2',
      type: 'saida',
      category: 'Compra de Chapas',
      description: 'Reposição parcial de chapas 8mm',
      amountCents: 185_000,
      createdAt: '2026-12-14T08:30:00-03:00',
    },
    {
      id: 'cf-demo-3',
      type: 'entrada',
      category: 'Venda PDV',
      description: 'Box Temperado e Espelhos — Obra Residencial',
      amountCents: 468_000,
      createdAt: '2026-12-05T14:20:00-03:00',
    },
    {
      id: 'cf-demo-4',
      type: 'entrada',
      category: 'Venda PDV',
      description: 'Fechamento de Sacada — Apto 402',
      amountCents: 615_000,
      createdAt: '2026-11-22T16:10:00-03:00',
    },
    {
      id: 'cf-demo-5',
      type: 'saida',
      category: 'Fornecedor Vidros',
      description: 'Pedido mensal de chapas temperadas',
      amountCents: 295_000,
      createdAt: '2026-11-10T10:00:00-03:00',
    },
    {
      id: 'cf-demo-6',
      type: 'entrada',
      category: 'Venda PDV',
      description: 'Portas Pivotantes e Janelas — Escritório Centro',
      amountCents: 540_000,
      createdAt: '2026-10-18T11:30:00-03:00',
    },
    {
      id: 'cf-demo-7',
      type: 'saida',
      category: 'Ferragens e Aluguel',
      description: 'Reposição de kits box e despesas fixas',
      amountCents: 260_000,
      createdAt: '2026-10-08T09:00:00-03:00',
    },
    {
      id: 'cf-demo-8',
      type: 'entrada',
      category: 'Venda PDV',
      description: 'Espelhos sob medida e manutenção',
      amountCents: 425_000,
      createdAt: '2026-09-21T15:00:00-03:00',
    },
    {
      id: 'cf-demo-9',
      type: 'saida',
      category: 'Compra de Chapas',
      description: 'Chapas 4mm, 8mm e silicone neutro',
      amountCents: 215_000,
      createdAt: '2026-09-12T08:45:00-03:00',
    },
    {
      id: 'cf-demo-10',
      type: 'entrada',
      category: 'Venda PDV',
      description: 'Boxes e janelas residenciais',
      amountCents: 380_000,
      createdAt: '2026-08-19T13:15:00-03:00',
    },
    {
      id: 'cf-demo-11',
      type: 'saida',
      category: 'Despesa Operacional',
      description: 'Chapas, frete e insumos',
      amountCents: 198_000,
      createdAt: '2026-08-06T09:30:00-03:00',
    },
  ];
}

export interface TenantSeedBundle {
  catalog: Catalog;
  stock: StockItem[];
  quotes: Quote[];
  sales: Sale[];
  cashFlow: CashFlowEntry[];
}

export function createTenantSeed(
  mode: 'default' | 'cristal' | 'horizonte' | 'empty',
): TenantSeedBundle {
  if (mode === 'empty') {
    return {
      catalog: structuredClone(DEMO_CATALOG),
      stock: [],
      quotes: [],
      sales: [],
      cashFlow: [],
    };
  }

  if (mode === 'cristal') {
    const cristalCatalog: Catalog = {
      glasses: [
        {
          id: 'glass-temp-incolor-8',
          name: 'Temperado Incolor Premium',
          thicknessMm: 8,
          sheetPriceCents: 87_000,
          pricePerM2Cents: calculatePricePerM2FromSheet(87_000),
          minAreaM2: 0.25,
          stockItemId: 'stock-chapa-incolor-8',
        },
        {
          id: 'glass-temp-fume-8',
          name: 'Temperado Fumê Obra',
          thicknessMm: 8,
          sheetPriceCents: 105_000,
          pricePerM2Cents: calculatePricePerM2FromSheet(105_000),
          minAreaM2: 0.25,
          stockItemId: 'stock-chapa-fume-8',
        },
        {
          id: 'glass-temp-verde-10',
          name: 'Temperado Verde Fachada',
          thicknessMm: 10,
          sheetPriceCents: 129_000,
          pricePerM2Cents: calculatePricePerM2FromSheet(129_000),
          minAreaM2: 0.25,
          stockItemId: 'stock-chapa-verde-10',
        },
        {
          id: 'glass-laminado-10',
          name: 'Laminado Acústico',
          thicknessMm: 10,
          sheetPriceCents: 156_000,
          pricePerM2Cents: calculatePricePerM2FromSheet(156_000),
          minAreaM2: 0.25,
          stockItemId: 'stock-chapa-lam-10',
        },
      ],
      hardware: [
        {
          id: 'hw-kit-box',
          name: 'Kit Box Inox Alto Padrão',
          unit: 'kit',
          unitPriceCents: 26_000,
          stockItemId: 'stock-hw-kit-box',
        },
        {
          id: 'hw-kit-porta',
          name: 'Kit Porta Pivotante Pesada',
          unit: 'kit',
          unitPriceCents: 38_000,
          stockItemId: 'stock-hw-kit-porta',
        },
        {
          id: 'hw-puxador-inox',
          name: 'Puxador Inox Escovado 60cm',
          unit: 'un',
          unitPriceCents: 18_500,
          stockItemId: 'stock-hw-puxador',
        },
        {
          id: 'hw-trinco-janela',
          name: 'Fecho Concha Reforçado',
          unit: 'un',
          unitPriceCents: 6_800,
          stockItemId: 'stock-hw-trinco',
        },
        {
          id: 'hw-silicone',
          name: 'Silicone Estrutural Neutro',
          unit: 'un',
          unitPriceCents: 4_500,
          stockItemId: 'stock-acc-silicone',
        },
      ],
    };

    const now = '2026-12-15T11:20:00-03:00';
    const q1Items: QuoteItemInput[] = [
      {
        id: 'cr-q1-1',
        preset: 'porta',
        glassId: 'glass-temp-verde-10',
        widthMm: 1000,
        heightMm: 2200,
        quantity: 4,
        hardware: [
          { hardwareId: 'hw-kit-porta', quantity: 1 },
          { hardwareId: 'hw-puxador-inox', quantity: 1 },
        ],
      },
      {
        id: 'cr-q1-2',
        preset: 'janela',
        glassId: 'glass-laminado-10',
        widthMm: 2400,
        heightMm: 1500,
        quantity: 3,
        hardware: [{ hardwareId: 'hw-trinco-janela', quantity: 2 }],
      },
    ];
    const calc1 = calculateQuote({ items: q1Items, discountCents: 25_000 }, cristalCatalog);

    const q2Items: QuoteItemInput[] = [
      {
        id: 'cr-q2-1',
        preset: 'box',
        glassId: 'glass-temp-fume-8',
        widthMm: 1600,
        heightMm: 1950,
        quantity: 6,
        hardware: [
          { hardwareId: 'hw-kit-box', quantity: 1 },
          { hardwareId: 'hw-silicone', quantity: 2 },
        ],
      },
    ];
    const calc2 = calculateQuote({ items: q2Items, discountCents: 15_000 }, cristalCatalog);

    return {
      catalog: cristalCatalog,
      stock: [
        {
          id: 'stock-chapa-verde-10',
          sku: 'CRP-TMP-10-VRD',
          name: 'Chapa Temperado Verde 10mm (Obra)',
          category: 'chapa',
          unit: 'm2',
          quantity: 84.0,
          minQuantity: 24,
          updatedAt: now,
        },
        {
          id: 'stock-chapa-lam-10',
          sku: 'CRP-LAM-10-INC',
          name: 'Chapa Laminado Acústico 10mm',
          category: 'chapa',
          unit: 'm2',
          quantity: 54.0,
          minQuantity: 18,
          updatedAt: now,
        },
        {
          id: 'stock-chapa-fume-8',
          sku: 'CRP-TMP-08-FUM',
          name: 'Chapa Temperado Fumê 8mm',
          category: 'chapa',
          unit: 'm2',
          quantity: 12.0,
          minQuantity: 18,
          updatedAt: now,
        },
        {
          id: 'stock-hw-kit-porta',
          sku: 'CRP-KIT-PRT-HD',
          name: 'Kit Ferragem Porta Pivotante Pesada',
          category: 'ferragem',
          unit: 'kit',
          quantity: 14,
          minQuantity: 4,
          updatedAt: now,
        },
        {
          id: 'stock-hw-puxador',
          sku: 'CRP-PUX-INOX-60',
          name: 'Puxador Tubular Inox Escovado',
          category: 'ferragem',
          unit: 'un',
          quantity: 22,
          minQuantity: 6,
          updatedAt: now,
        },
        {
          id: 'stock-acc-silicone',
          sku: 'CRP-SIL-EST',
          name: 'Silicone Estrutural Neutro',
          category: 'acessorio',
          unit: 'un',
          quantity: 28,
          minQuantity: 10,
          updatedAt: now,
        },
      ],
      quotes: [
        {
          id: 'cr-quote-1',
          code: 'ORC-0101',
          customerName: 'Habitar Construtora S/A',
          items: q1Items,
          calculatedItems: calc1.calculatedItems,
          subtotalCents: calc1.subtotalCents,
          discountCents: calc1.discountCents,
          totalCents: calc1.totalCents,
          status: 'aprovado',
          createdAt: '2026-12-15T09:10:00-03:00',
        },
        {
          id: 'cr-quote-2',
          code: 'ORC-0102',
          customerName: 'Residencial Jardins Torre B',
          items: q2Items,
          calculatedItems: calc2.calculatedItems,
          subtotalCents: calc2.subtotalCents,
          discountCents: calc2.discountCents,
          totalCents: calc2.totalCents,
          status: 'rascunho',
          createdAt: '2026-12-15T10:45:00-03:00',
        },
      ],
      sales: [
        {
          id: 'cr-sale-1',
          code: 'VND-0101',
          customerName: 'Habitar Construtora — Fachada Loja 04',
          items: [
            {
              description: 'Laminado Incolor 10mm (3000x2000mm)',
              quantity: 2,
              unitPriceCents: 264_000,
              totalCents: 528_000,
              stockItemId: 'stock-chapa-lam-10',
              stockUnitsToDeduct: 12,
            },
            {
              description: 'Kit Ferragem Porta Pivotante',
              quantity: 2,
              unitPriceCents: 29_000,
              totalCents: 58_000,
              stockItemId: 'stock-hw-kit-porta',
              stockUnitsToDeduct: 2,
            },
          ],
          discountCents: 16_000,
          totalCents: 570_000,
          paymentMethod: 'pix',
          payments: [
            { method: 'pix', amountCents: 270_000 },
            { method: 'cartao_credito', amountCents: 300_000, installments: 6 },
          ],
          autoDeductStock: true,
          createdAt: '2026-12-15T09:50:00-03:00',
        },
        {
          id: 'cr-sale-2',
          code: 'VND-0102',
          customerName: 'Clínica Vida Plena',
          items: [
            {
              description: 'Temperado Verde 10mm (2000x2100mm)',
              quantity: 1,
              unitPriceCents: 159_600,
              totalCents: 159_600,
              stockItemId: 'stock-chapa-verde-10',
              stockUnitsToDeduct: 4.2,
            },
          ],
          discountCents: 0,
          totalCents: 159_600,
          paymentMethod: 'cartao_credito',
          payments: [{ method: 'cartao_credito', amountCents: 159_600, installments: 4 }],
          autoDeductStock: true,
          createdAt: '2026-12-15T11:15:00-03:00',
        },
      ],
      cashFlow: [
        {
          id: 'cr-cf-1',
          type: 'entrada',
          category: 'Venda PDV',
          description: 'Venda VND-0102 — Clínica Vida Plena',
          amountCents: 159_600,
          saleId: 'cr-sale-2',
          createdAt: '2026-12-15T11:15:00-03:00',
        },
        {
          id: 'cr-cf-2',
          type: 'entrada',
          category: 'Venda PDV',
          description: 'Venda VND-0101 — Habitar Construtora',
          amountCents: 570_000,
          saleId: 'cr-sale-1',
          createdAt: '2026-12-15T09:50:00-03:00',
        },
        {
          id: 'cr-cf-3',
          type: 'saida',
          category: 'Fornecedor Vidros',
          description: 'Pedido 20 chapas 10mm Distribuidora Sul',
          amountCents: 310_000,
          createdAt: '2026-12-15T08:15:00-03:00',
        },
        {
          id: 'cr-cf-4',
          type: 'entrada',
          category: 'Obra Corporativa',
          description: 'Habitar Construtora — Lote Novembro',
          amountCents: 1_240_000,
          createdAt: '2026-11-24T15:00:00-03:00',
        },
        {
          id: 'cr-cf-5',
          type: 'saida',
          category: 'Fornecedor Vidros',
          description: 'Laminado 10mm e ferragens inox',
          amountCents: 640_000,
          createdAt: '2026-11-11T10:20:00-03:00',
        },
        {
          id: 'cr-cf-6',
          type: 'entrada',
          category: 'Obra Corporativa',
          description: 'Shopping Central — Vitrines Ala Norte',
          amountCents: 980_000,
          createdAt: '2026-10-19T14:00:00-03:00',
        },
        {
          id: 'cr-cf-7',
          type: 'saida',
          category: 'Logística e Chapas',
          description: 'Chapas temperadas e transporte especializado',
          amountCents: 520_000,
          createdAt: '2026-10-07T09:10:00-03:00',
        },
        {
          id: 'cr-cf-8',
          type: 'entrada',
          category: 'Obra Corporativa',
          description: 'Edifício Solaris — Fachadas',
          amountCents: 1_120_000,
          createdAt: '2026-09-25T16:30:00-03:00',
        },
        {
          id: 'cr-cf-9',
          type: 'saida',
          category: 'Fornecedor Vidros',
          description: 'Reposição estoque 10mm',
          amountCents: 590_000,
          createdAt: '2026-09-10T08:40:00-03:00',
        },
      ],
    };
  }

  if (mode === 'horizonte') {
    const horizonteCatalog: Catalog = {
      glasses: [
        {
          id: 'glass-temp-incolor-8',
          name: 'Temperado Incolor Balcão',
          thicknessMm: 8,
          sheetPriceCents: 72_000,
          pricePerM2Cents: calculatePricePerM2FromSheet(72_000),
          minAreaM2: 0.25,
          stockItemId: 'stock-chapa-incolor-8',
        },
        {
          id: 'glass-comum-incolor-4',
          name: 'Comum Incolor 4mm',
          thicknessMm: 4,
          sheetPriceCents: 36_000,
          pricePerM2Cents: calculatePricePerM2FromSheet(36_000),
          minAreaM2: 0.25,
          stockItemId: 'stock-chapa-comum-4',
        },
        {
          id: 'glass-espelho-prata-4',
          name: 'Espelho Prata Lapidado',
          thicknessMm: 4,
          sheetPriceCents: 75_000,
          pricePerM2Cents: calculatePricePerM2FromSheet(75_000),
          minAreaM2: 0.25,
          stockItemId: 'stock-chapa-espelho-4',
        },
      ],
      hardware: [
        {
          id: 'hw-kit-box',
          name: 'Kit Box Econômico Branco',
          unit: 'kit',
          unitPriceCents: 15_500,
          stockItemId: 'stock-hw-kit-box',
        },
        {
          id: 'hw-silicone',
          name: 'Silicone Neutro Bisnaga',
          unit: 'un',
          unitPriceCents: 2_600,
          stockItemId: 'stock-acc-silicone',
        },
      ],
    };

    const now = '2026-12-15T10:00:00-03:00';
    const hzItems: QuoteItemInput[] = [
      {
        id: 'hz-q1-1',
        preset: 'espelho',
        glassId: 'glass-espelho-prata-4',
        widthMm: 900,
        heightMm: 1200,
        quantity: 2,
        hardware: [{ hardwareId: 'hw-silicone', quantity: 1 }],
      },
    ];
    const hzCalc = calculateQuote({ items: hzItems, discountCents: 0 }, horizonteCatalog);

    return {
      catalog: horizonteCatalog,
      stock: [
        {
          id: 'stock-chapa-espelho-4',
          sku: 'HRZ-ESP-04',
          name: 'Chapa Espelho Prata 4mm',
          category: 'chapa',
          unit: 'm2',
          quantity: 6.0,
          minQuantity: 12,
          updatedAt: now,
        },
        {
          id: 'stock-chapa-incolor-8',
          sku: 'HRZ-INC-08',
          name: 'Chapa Temperado Incolor 8mm',
          category: 'chapa',
          unit: 'm2',
          quantity: 18.0,
          minQuantity: 6,
          updatedAt: now,
        },
        {
          id: 'stock-hw-kit-box',
          sku: 'HRZ-KIT-BOX',
          name: 'Kit Ferragem Box Padrão',
          category: 'ferragem',
          unit: 'kit',
          quantity: 2,
          minQuantity: 4,
          updatedAt: now,
        },
        {
          id: 'stock-acc-silicone',
          sku: 'HRZ-SIL-01',
          name: 'Silicone Neutro Incolor',
          category: 'acessorio',
          unit: 'un',
          quantity: 0,
          minQuantity: 5,
          updatedAt: now,
        },
      ],
      quotes: [
        {
          id: 'hz-quote-1',
          code: 'ORC-0011',
          customerName: 'Salão Beleza & Estilo',
          items: hzItems,
          calculatedItems: hzCalc.calculatedItems,
          subtotalCents: hzCalc.subtotalCents,
          discountCents: 0,
          totalCents: hzCalc.totalCents,
          status: 'rascunho',
          createdAt: '2026-12-15T09:30:00-03:00',
        },
      ],
      sales: [
        {
          id: 'hz-sale-1',
          code: 'VND-0021',
          customerName: 'Balcão — Dona Lúcia',
          items: [
            {
              description: 'Espelho Prata 4mm (600x800mm)',
              quantity: 1,
              unitPriceCents: 13_920,
              totalCents: 13_920,
              stockItemId: 'stock-chapa-espelho-4',
              stockUnitsToDeduct: 0.48,
            },
          ],
          discountCents: 0,
          totalCents: 13_920,
          paymentMethod: 'dinheiro',
          payments: [{ method: 'dinheiro', amountCents: 13_920 }],
          autoDeductStock: true,
          createdAt: '2026-12-15T08:40:00-03:00',
        },
      ],
      cashFlow: [
        {
          id: 'hz-cf-1',
          type: 'entrada',
          category: 'Venda Balcão',
          description: 'Venda VND-0021 — Dona Lúcia',
          amountCents: 13_920,
          saleId: 'hz-sale-1',
          createdAt: '2026-12-15T08:40:00-03:00',
        },
      ],
    };
  }

  return {
    catalog: structuredClone(DEMO_CATALOG),
    stock: createDemoStockSeed(),
    quotes: createDemoQuotesSeed(),
    sales: createDemoSalesSeed(),
    cashFlow: createDemoCashFlowSeed(),
  };
}
