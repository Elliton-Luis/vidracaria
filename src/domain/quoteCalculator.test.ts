import { describe, expect, it } from 'vitest';
import {
  buildSaleItemsFromQuote,
  calculatePricePerM2FromSheet,
  calculateQuote,
  calculateSheetsPerUnit,
} from './quoteCalculator';
import { Catalog, DomainValidationError, Quote } from './types';

const TEST_CATALOG: Catalog = {
  glasses: [
    {
      id: 'g-8mm',
      name: 'Temperado Incolor',
      thicknessMm: 8,
      pricePerM2Cents: 26_000,
      minAreaM2: 0.25,
      stockItemId: 'stock-g-8mm',
    },
    {
      id: 'g-no-min',
      name: 'Comum Incolor',
      thicknessMm: 4,
      pricePerM2Cents: 10_000,
      stockItemId: 'stock-g-4mm',
    },
  ],
  hardware: [
    {
      id: 'hw-kit',
      name: 'Kit Box',
      unit: 'kit',
      unitPriceCents: 18_500,
      stockItemId: 'stock-hw-kit',
    },
    {
      id: 'hw-sil',
      name: 'Silicone',
      unit: 'un',
      unitPriceCents: 3_200,
      stockItemId: 'stock-hw-sil',
    },
  ],
};

describe('calculateQuote', () => {
  it('test_calculateQuote_whenAreaAboveMinimumWithHardwareAndDiscount_returnsExactCents', () => {
    const result = calculateQuote(
      {
        items: [
          {
            id: 'item-1',
            preset: 'box',
            glassId: 'g-8mm',
            widthMm: 1400,
            heightMm: 1900,
            quantity: 2,
            hardware: [
              { hardwareId: 'hw-kit', quantity: 1 },
              { hardwareId: 'hw-sil', quantity: 2 },
            ],
          },
        ],
        discountCents: 5_000,
      },
      TEST_CATALOG,
    );

    // 1.4m * 1.9m = 2.66 m2 * 26000 = 69160 cents
    // hardware = 18500 + 2 * 3200 = 24900 cents
    // unitTotal = 94060 cents; lineTotal (qty 2) = 188120 cents
    expect(result.calculatedItems).toHaveLength(1);
    expect(result.calculatedItems[0].realAreaM2).toBeCloseTo(2.66, 6);
    expect(result.calculatedItems[0].chargeableAreaM2).toBeCloseTo(2.66, 6);
    expect(result.calculatedItems[0].unitGlassCents).toBe(69_160);
    expect(result.calculatedItems[0].unitHardwareCents).toBe(24_900);
    expect(result.calculatedItems[0].unitTotalCents).toBe(94_060);
    expect(result.calculatedItems[0].lineTotalCents).toBe(188_120);
    expect(result.subtotalCents).toBe(188_120);
    expect(result.totalCents).toBe(183_120);
  });

  it('test_calculateQuote_whenAreaBelowMinimum_appliesMinAreaM2', () => {
    const result = calculateQuote(
      {
        items: [
          {
            id: 'item-small',
            preset: 'chapa',
            glassId: 'g-8mm',
            widthMm: 300,
            heightMm: 400,
            quantity: 1,
            hardware: [],
          },
        ],
        discountCents: 0,
      },
      TEST_CATALOG,
    );

    // real = 0.12 m2, chargeable = 0.25 m2 * 26000 = 6500 cents
    expect(result.calculatedItems[0].realAreaM2).toBeCloseTo(0.12, 6);
    expect(result.calculatedItems[0].chargeableAreaM2).toBe(0.25);
    expect(result.calculatedItems[0].unitGlassCents).toBe(6_500);
    expect(result.totalCents).toBe(6_500);
  });

  it('test_calculateQuote_whenMinAreaOmitted_usesRealAreaAndRounds', () => {
    const result = calculateQuote(
      {
        items: [
          {
            id: 'item-real',
            preset: 'chapa',
            glassId: 'g-no-min',
            widthMm: 333,
            heightMm: 333,
            quantity: 1,
            hardware: [],
          },
        ],
        discountCents: 0,
      },
      TEST_CATALOG,
    );

    // 0.333 * 0.333 = 0.110889 m2 * 10000 = 1108.89 -> 1109 cents
    expect(result.calculatedItems[0].chargeableAreaM2).toBeCloseTo(0.110889, 6);
    expect(result.calculatedItems[0].unitGlassCents).toBe(1_109);
  });

  it('test_calculateQuote_whenEmptyItemsAllowed_returnsZeroTotals', () => {
    const result = calculateQuote({ items: [], discountCents: 0 }, TEST_CATALOG);
    expect(result.calculatedItems).toEqual([]);
    expect(result.subtotalCents).toBe(0);
    expect(result.totalCents).toBe(0);
  });

  it('test_calculateQuote_whenEmptyItemsDisallowed_throwsDomainValidationError', () => {
    expect(() =>
      calculateQuote(
        { items: [], discountCents: 0, allowEmptyItems: false },
        TEST_CATALOG,
      ),
    ).toThrow(DomainValidationError);
  });

  it('test_calculateQuote_whenInvalidDimensionsOrDiscount_throwsDomainValidationError', () => {
    const invalidInputs = [
      { widthMm: 0, heightMm: 1000, quantity: 1, discountCents: 0 },
      { widthMm: -100, heightMm: 1000, quantity: 1, discountCents: 0 },
      { widthMm: 10_001, heightMm: 1000, quantity: 1, discountCents: 0 },
      { widthMm: 500.5, heightMm: 1000, quantity: 1, discountCents: 0 },
      { widthMm: Number.NaN, heightMm: 1000, quantity: 1, discountCents: 0 },
      { widthMm: 1000, heightMm: 1000, quantity: 0, discountCents: 0 },
      { widthMm: 1000, heightMm: 1000, quantity: 1, discountCents: -1 },
      { widthMm: 1000, heightMm: 1000, quantity: 1, discountCents: 999_999 },
    ];

    for (const invalid of invalidInputs) {
      expect(() =>
        calculateQuote(
          {
            items: [
              {
                id: 'bad',
                preset: 'chapa',
                glassId: 'g-8mm',
                widthMm: invalid.widthMm,
                heightMm: invalid.heightMm,
                quantity: invalid.quantity,
                hardware: [],
              },
            ],
            discountCents: invalid.discountCents,
          },
          TEST_CATALOG,
        ),
      ).toThrow(DomainValidationError);
    }
  });
  it('test_calculateQuote_whenSheetPriceProvided_computesM2AsSheetTimesTwoDividedBySix', () => {
    const sheetCatalog: Catalog = {
      glasses: [
        {
          id: 'g-sheet',
          name: 'Temperado 8mm',
          thicknessMm: 8,
          sheetPriceCents: 90_000, // R$ 900,00 -> 900 * 2 / 6 = R$ 300,00/m2
          pricePerM2Cents: 1, // deve ser ignorado quando sheetPriceCents existir
          minAreaM2: 0.25,
        },
      ],
      hardware: [],
    };

    expect(calculatePricePerM2FromSheet(90_000)).toBe(30_000);

    const result = calculateQuote(
      {
        items: [
          {
            id: 'i-sheet',
            preset: 'box',
            glassId: 'g-sheet',
            widthMm: 1000,
            heightMm: 2000,
            quantity: 1,
            hardware: [],
          },
        ],
        discountCents: 0,
      },
      sheetCatalog,
    );

    expect(result.calculatedItems[0].effectivePricePerM2Cents).toBe(30_000);
    expect(result.calculatedItems[0].unitGlassCents).toBe(60_000);
    expect(result.calculatedItems[0].sheetsPerUnit).toBe(1);
    expect(result.calculatedItems[0].exceedsSingleSheet).toBe(false);
  });

  it('test_calculateSheetsPerUnit_whenExceedingSingle6m2SheetDimensions_returnsMultipleSheets', () => {
    // Cabe em 1 chapa (3000x2000mm = 6m2)
    expect(calculateSheetsPerUnit(2800, 1900)).toBe(1);
    expect(calculateSheetsPerUnit(1900, 2800)).toBe(1); // rotacionado cabe

    // Excede comprimento de 3000mm -> 2 chapas
    expect(calculateSheetsPerUnit(3200, 1500)).toBe(2);

    // Excede 2000mm nos dois eixos (2500x2500 = 6.25m2) -> 2 chapas
    expect(calculateSheetsPerUnit(2500, 2500)).toBe(2);

    // Verifica propagação no cálculo do orçamento
    const result = calculateQuote(
      {
        items: [
          {
            id: 'i-large',
            preset: 'chapa',
            glassId: 'g-8mm',
            widthMm: 3500,
            heightMm: 2200,
            quantity: 2,
            hardware: [],
          },
        ],
        discountCents: 0,
      },
      TEST_CATALOG,
    );

    expect(result.calculatedItems[0].exceedsSingleSheet).toBe(true);
    expect(result.calculatedItems[0].sheetsPerUnit).toBe(2);
    expect(result.calculatedItems[0].totalSheetsRequired).toBe(4);
  });
});

describe('buildSaleItemsFromQuote', () => {
  it('test_buildSaleItemsFromQuote_whenQuoteHasGlassAndHardware_expandsStockDeductions', () => {
    const items = [
      {
        id: 'i-1',
        preset: 'box' as const,
        glassId: 'g-8mm',
        widthMm: 1000,
        heightMm: 2000,
        quantity: 2,
        hardware: [{ hardwareId: 'hw-kit', quantity: 1 }],
      },
    ];
    const calc = calculateQuote({ items, discountCents: 0 }, TEST_CATALOG);
    const quote: Quote = {
      id: 'q-1',
      code: 'ORC-0001',
      customerName: 'Cliente Teste',
      items,
      calculatedItems: calc.calculatedItems,
      subtotalCents: calc.subtotalCents,
      discountCents: 0,
      totalCents: calc.totalCents,
      status: 'aprovado',
      createdAt: '2026-12-14T10:00:00Z',
    };

    const saleItems = buildSaleItemsFromQuote(quote, TEST_CATALOG);
    expect(saleItems).toHaveLength(2);
    expect(saleItems[0]).toMatchObject({
      quantity: 2,
      unitPriceCents: 52_000,
      totalCents: 104_000,
      stockItemId: 'stock-g-8mm',
      stockUnitsToDeduct: 4,
    });
    expect(saleItems[1]).toMatchObject({
      quantity: 2,
      unitPriceCents: 18_500,
      totalCents: 37_000,
      stockItemId: 'stock-hw-kit',
      stockUnitsToDeduct: 2,
    });
  });
});
