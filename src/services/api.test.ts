import { beforeEach, describe, expect, it } from 'vitest';
import { buildSaleItemsFromQuote } from '../domain/quoteCalculator';
import { DomainValidationError } from '../domain/types';
import {
  addCashFlowEntry,
  adjustStock,
  createSale,
  createStockItem,
  deleteStockItem,
  getCatalog,
  getFinancialSummary,
  listCashFlow,
  listQuotes,
  listSales,
  listStock,
  renameStockItem,
  resetDemoData,
  saveQuote,
  setActiveAccountContext,
} from './api';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

describe('services/api', () => {
  let rawStore: Map<string, string>;

  beforeEach(async () => {
    rawStore = installMemoryLocalStorage();
    setActiveAccountContext('acc-default', 'default');
    await resetDemoData();
  });

  it('test_saveQuote_whenValid_persistsInLocalStorageAndComputesTotals', async () => {
    const saved = await saveQuote({
      customerName: 'Vidros Silva',
      items: [
        {
          id: 'item-1',
          preset: 'chapa',
          glassId: 'glass-temp-incolor-8',
          widthMm: 1000,
          heightMm: 1000,
          quantity: 1,
          hardware: [],
        },
      ],
      discountCents: 1_000,
      status: 'rascunho',
    });

    expect(saved.code).toBe('ORC-0003');
    expect(saved.subtotalCents).toBe(26_000);
    expect(saved.totalCents).toBe(25_000);

    const listed = await listQuotes();
    expect(listed.some((q) => q.id === saved.id)).toBe(true);
  });

  it('test_loadCollection_whenLocalStorageCorrupted_recoversWithSeed', async () => {
    rawStore.set('vidracaria_demo_v1:quotes', '{invalid-json');
    const quotes = await listQuotes();
    expect(quotes.length).toBeGreaterThanOrEqual(2);
  });

  it('test_createSale_fromQuote_convertsQuoteDeductsStockAndCreatesCashFlow', async () => {
    const catalog = await getCatalog();
    const quotesBefore = await listQuotes();
    const targetQuote = quotesBefore.find((q) => q.status === 'aprovado')!;
    const stockBefore = await listStock();
    const sheetBefore = stockBefore.find((s) => s.id === 'stock-chapa-incolor-8')!;

    const saleItems = buildSaleItemsFromQuote(targetQuote, catalog);
    const { sale } = await createSale({
      quoteId: targetQuote.id,
      customerName: targetQuote.customerName,
      items: saleItems,
      discountCents: targetQuote.discountCents,
      paymentMethod: 'pix',
      autoDeductStock: true,
    });

    expect(sale.totalCents).toBe(targetQuote.totalCents);

    const quotesAfter = await listQuotes();
    const convertedQuote = quotesAfter.find((q) => q.id === targetQuote.id)!;
    expect(convertedQuote.status).toBe('convertido');

    await expect(
      createSale({
        quoteId: targetQuote.id,
        customerName: targetQuote.customerName,
        items: saleItems,
        discountCents: targetQuote.discountCents,
        paymentMethod: 'dinheiro',
        autoDeductStock: false,
      }),
    ).rejects.toThrow(DomainValidationError);

    const stockAfter = await listStock();
    const sheetAfter = stockAfter.find((s) => s.id === 'stock-chapa-incolor-8')!;
    expect(sheetAfter.quantity).toBeCloseTo(sheetBefore.quantity - 2.66, 4);

    const cashFlow = await listCashFlow();
    const entry = cashFlow.find((c) => c.saleId === sale.id);
    expect(entry).toBeDefined();
    expect(entry?.type).toBe('entrada');
    expect(entry?.amountCents).toBe(sale.totalCents);
  });

  it('test_createSale_whenStockInsufficient_clampsAtZeroAndReturnsLowStockAlert', async () => {
    const { lowStockAlerts } = await createSale({
      customerName: 'Balcão',
      items: [
        {
          description: 'Silicone Neutro Incolor',
          quantity: 10,
          unitPriceCents: 3_200,
          totalCents: 32_000,
          stockItemId: 'stock-acc-silicone',
          stockUnitsToDeduct: 10,
        },
      ],
      discountCents: 0,
      paymentMethod: 'dinheiro',
      autoDeductStock: true,
    });

    expect(lowStockAlerts.some((item) => item.id === 'stock-acc-silicone')).toBe(true);
    const stock = await listStock();
    const silicone = stock.find((s) => s.id === 'stock-acc-silicone')!;
    expect(silicone.quantity).toBe(0);
  });

  it('test_createStockItem_whenValidOrAutoSku_persistsAndRejectsDuplicates', async () => {
    const custom = await createStockItem({
      sku: 'chp-tmp-08-brz',
      name: 'Chapa Temperado Bronze 8mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 12,
      minQuantity: 6,
    });

    expect(custom.sku).toBe('CHP-TMP-08-BRZ');
    expect(custom.quantity).toBe(12);

    const auto = await createStockItem({
      name: 'Roldana Dupla Box',
      category: 'ferragem',
      unit: 'un',
      quantity: 20,
      minQuantity: 5,
    });
    expect(auto.sku).toMatch(/^FRG-\d{4}$/);

    const listed = await listStock();
    expect(listed.some((s) => s.id === custom.id)).toBe(true);
    expect(listed.some((s) => s.id === auto.id)).toBe(true);

    await expect(
      createStockItem({
        sku: 'CHP-TMP-08-BRZ',
        name: 'Duplicado',
        category: 'chapa',
        unit: 'm2',
        quantity: 6,
        minQuantity: 2,
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('test_createStockItem_withPrice_syncsWithCatalogAndSupportsDelete', async () => {
    const created = await createStockItem({
      name: 'Temperado Bronze 8mm',
      category: 'chapa',
      unit: 'm2',
      quantity: 12,
      minQuantity: 6,
      thicknessMm: 8,
      sheetPriceCents: 84_000, // 840 * 2 / 6 = R$ 280,00/m²
    });

    const catalogAfterCreate = await getCatalog();
    const addedGlass = catalogAfterCreate.glasses.find((g) => g.stockItemId === created.id);
    expect(addedGlass).toBeDefined();
    expect(addedGlass?.pricePerM2Cents).toBe(28_000);

    await deleteStockItem(created.id);
    const stockAfterDelete = await listStock();
    expect(stockAfterDelete.some((s) => s.id === created.id)).toBe(false);
  });

  it('test_renameStockItem_updatesNameAndRejectsEmpty', async () => {
    const updated = await renameStockItem('stock-acc-silicone', 'Silicone Neutro Premium');
    expect(updated.name).toBe('Silicone Neutro Premium');

    const listed = await listStock();
    expect(listed.find((s) => s.id === 'stock-acc-silicone')?.name).toBe('Silicone Neutro Premium');

    await expect(renameStockItem('stock-acc-silicone', '   ')).rejects.toThrow(
      DomainValidationError,
    );
  });

  it('test_adjustStock_whenResultNegative_throwsDomainValidationError', async () => {
    await expect(adjustStock('stock-acc-silicone', -999, 'Perda')).rejects.toThrow(
      DomainValidationError,
    );
  });

  it('test_createSale_withTwoPaymentsAndCreditInstallments_persistsPaymentBreakdown', async () => {
    const { sale } = await createSale({
      customerName: 'Habitar Construtora',
      items: [
        {
          description: 'Box Temperado 8mm',
          quantity: 1,
          unitPriceCents: 150_000,
          totalCents: 150_000,
        },
      ],
      discountCents: 0,
      paymentMethod: 'pix',
      payments: [
        { method: 'pix', amountCents: 50_000 },
        { method: 'cartao_credito', amountCents: 100_000, installments: 5 },
      ],
      autoDeductStock: false,
    });

    expect(sale.payments).toHaveLength(2);
    expect(sale.payments?.[0]).toEqual({
      method: 'pix',
      amountCents: 50_000,
      installments: undefined,
    });
    expect(sale.payments?.[1]).toEqual({
      method: 'cartao_credito',
      amountCents: 100_000,
      installments: 5,
    });

    // Soma diferente do total deve falhar
    await expect(
      createSale({
        customerName: 'Habitar Construtora',
        items: [
          {
            description: 'Box Temperado 8mm',
            quantity: 1,
            unitPriceCents: 100_000,
            totalCents: 100_000,
          },
        ],
        discountCents: 0,
        paymentMethod: 'pix',
        payments: [
          { method: 'pix', amountCents: 40_000 },
          { method: 'cartao_credito', amountCents: 40_000, installments: 2 },
        ],
        autoDeductStock: false,
      }),
    ).rejects.toThrow(DomainValidationError);
  });

  it('test_setActiveAccountContext_isolatesAccountsAndSupportsEmptyCleanAccount', async () => {
    setActiveAccountContext('acc-limpa', 'empty');
    expect(await listQuotes()).toHaveLength(0);
    expect(await listSales()).toHaveLength(0);
    expect(await listStock()).toHaveLength(0);
    expect(await listCashFlow()).toHaveLength(0);

    setActiveAccountContext('acc-cristal', 'cristal');
    const cristalSales = await listSales();
    const cristalCatalog = await getCatalog();
    expect(cristalSales.some((s) => s.code === 'VND-0101')).toBe(true);
    expect(cristalCatalog.glasses[0].sheetPriceCents).toBe(87_000);

    setActiveAccountContext('acc-horizonte', 'horizonte');
    const horizonteCatalog = await getCatalog();
    expect(horizonteCatalog.glasses[0].sheetPriceCents).toBe(72_000);

    // Conta padrão permanece isolada
    setActiveAccountContext('acc-default', 'default');
    const defaultSales = await listSales();
    const defaultCatalog = await getCatalog();
    expect(defaultSales.some((s) => s.code === 'VND-0001')).toBe(true);
    expect(defaultSales.some((s) => s.code === 'VND-0101')).toBe(false);
    expect(defaultCatalog.glasses[0].sheetPriceCents).toBe(78_000);
  });

  it('test_resetDemoData_whenModified_restoresInitialSeed', async () => {
    await addCashFlowEntry({
      type: 'saida',
      category: 'Frete',
      description: 'Entrega extra',
      amountCents: 10_000,
    });
    const summaryBefore = await getFinancialSummary();
    await resetDemoData();
    const summaryAfter = await getFinancialSummary();
    const salesAfter = await listSales();

    expect(summaryAfter.totalOutCents).toBe(summaryBefore.totalOutCents - 10_000);
    expect(salesAfter).toHaveLength(1);
  });
});
