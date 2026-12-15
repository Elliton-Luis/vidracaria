import { beforeEach, describe, expect, it } from 'vitest';
import { buildSaleItemsFromQuote } from '../domain/quoteCalculator';
import { DomainValidationError } from '../domain/types';
import {
  addCashFlowEntry,
  adjustStock,
  createSale,
  getCatalog,
  getFinancialSummary,
  listCashFlow,
  listQuotes,
  listSales,
  listStock,
  resetDemoData,
  saveQuote,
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

  it('test_adjustStock_whenResultNegative_throwsDomainValidationError', async () => {
    await expect(adjustStock('stock-acc-silicone', -999, 'Perda')).rejects.toThrow(
      DomainValidationError,
    );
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
