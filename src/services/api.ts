import { createTenantSeed } from '../data/demoSeed';
import { AccountSeedMode } from './accountStore';
import { calculatePricePerM2FromSheet, calculateQuote } from '../domain/quoteCalculator';
import {
  CashFlowEntry,
  Catalog,
  DomainValidationError,
  FinancialSummary,
  GlassThicknessMm,
  PaymentMethod,
  Quote,
  QuoteStatus,
  Sale,
  SaleItem,
  SalePaymentEntry,
  StockCategory,
  StockItem,
} from '../domain/types';

const STORAGE_PREFIX = 'vidracaria_demo_v1:';
let currentAccountId = 'acc-default';
let currentSeedMode: AccountSeedMode = 'default';

export function setActiveAccountContext(accountId: string, seedMode: AccountSeedMode): void {
  currentAccountId = accountId || 'acc-default';
  currentSeedMode = seedMode;
}

function getStorageKeys() {
  const scope = currentAccountId === 'acc-default' ? '' : `${currentAccountId}:`;
  return {
    quotes: `${STORAGE_PREFIX}${scope}quotes`,
    sales: `${STORAGE_PREFIX}${scope}sales`,
    stock: `${STORAGE_PREFIX}${scope}stock`,
    cashFlow: `${STORAGE_PREFIX}${scope}cashflow`,
  } as const;
}

function getCatalogSeed() {
  return createTenantSeed(currentSeedMode).catalog;
}
function getQuotesSeed() {
  return createTenantSeed(currentSeedMode).quotes;
}
function getSalesSeed() {
  return createTenantSeed(currentSeedMode).sales;
}
function getStockSeed() {
  return createTenantSeed(currentSeedMode).stock;
}
function getCashFlowSeed() {
  return createTenantSeed(currentSeedMode).cashFlow;
}

const memoryFallback = new Map<string, string>();

function readStorageRaw(key: string): string | null {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      return globalThis.localStorage.getItem(key);
    }
  } catch {
    // Fallback to in-memory storage when localStorage is blocked
  }
  return memoryFallback.get(key) ?? null;
}

function writeStorageRaw(key: string, value: string): void {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      globalThis.localStorage.setItem(key, value);
      return;
    }
  } catch {
    // Fallback to in-memory storage when localStorage is blocked
  }
  memoryFallback.set(key, value);
}

function loadCollection<T>(key: string, createSeed: () => T[]): T[] {
  const raw = readStorageRaw(key);
  if (raw !== null) {
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed as T[];
      }
    } catch {
      // Corrupted JSON: recover gracefully with default seed
    }
  }

  const seed = createSeed();
  writeStorageRaw(key, JSON.stringify(seed));
  return seed;
}

function saveCollection<T>(key: string, items: T[]): void {
  writeStorageRaw(key, JSON.stringify(items));
}

function generateId(prefix: string): string {
  if (typeof globalThis.crypto?.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatSequentialCode(prefix: string, existingCodes: string[]): string {
  let maxNumber = 0;
  for (const code of existingCodes) {
    const match = code.match(/(\d+)$/);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (parsed > maxNumber) {
        maxNumber = parsed;
      }
    }
  }
  return `${prefix}-${String(maxNumber + 1).padStart(4, '0')}`;
}

function buildEffectiveCatalog(): Catalog {
  const base = structuredClone(getCatalogSeed());
  const stock = loadCollection<StockItem>(getStorageKeys().stock, getStockSeed);

  const existingGlassStockIds = new Set(
    base.glasses.map((g) => g.stockItemId).filter(Boolean),
  );
  const existingHwStockIds = new Set(
    base.hardware.map((h) => h.stockItemId).filter(Boolean),
  );

  for (const item of stock) {
    if (
      item.category === 'chapa' &&
      item.sheetPriceCents &&
      item.sheetPriceCents > 0 &&
      !existingGlassStockIds.has(item.id)
    ) {
      base.glasses.push({
        id: `glass-custom-${item.id}`,
        name: item.name,
        thicknessMm: item.thicknessMm ?? 8,
        sheetPriceCents: item.sheetPriceCents,
        pricePerM2Cents: calculatePricePerM2FromSheet(item.sheetPriceCents),
        minAreaM2: 0.25,
        stockItemId: item.id,
      });
    } else if (
      item.category !== 'chapa' &&
      item.unitPriceCents &&
      item.unitPriceCents > 0 &&
      !existingHwStockIds.has(item.id)
    ) {
      base.hardware.push({
        id: `hw-custom-${item.id}`,
        name: item.name,
        unit: item.unit,
        unitPriceCents: item.unitPriceCents,
        stockItemId: item.id,
      });
    }
  }

  return base;
}

export async function getCatalog(): Promise<Catalog> {
  return buildEffectiveCatalog();
}

export async function listQuotes(): Promise<Quote[]> {
  return loadCollection<Quote>(getStorageKeys().quotes, getQuotesSeed);
}

export type SaveQuoteInput = Omit<
  Quote,
  'id' | 'code' | 'calculatedItems' | 'subtotalCents' | 'totalCents' | 'createdAt'
> & { id?: string };

export async function saveQuote(input: SaveQuoteInput): Promise<Quote> {
  const customerName = input.customerName.trim();
  if (!customerName) {
    throw new DomainValidationError('Nome do cliente é obrigatório.');
  }

  const calculated = calculateQuote(
    {
      items: input.items,
      discountCents: input.discountCents,
      allowEmptyItems: false,
    },
    buildEffectiveCatalog(),
  );

  const quotes = loadCollection<Quote>(getStorageKeys().quotes, getQuotesSeed);
  const now = new Date().toISOString();

  if (input.id) {
    const existingIndex = quotes.findIndex((q) => q.id === input.id);
    if (existingIndex === -1) {
      throw new DomainValidationError(`Orçamento não encontrado: ${input.id}.`);
    }
    const existing = quotes[existingIndex];
    if (existing.status === 'convertido') {
      throw new DomainValidationError('Orçamento já convertido em venda não pode ser alterado.');
    }

    const updated: Quote = {
      ...existing,
      customerName,
      items: structuredClone(input.items),
      calculatedItems: calculated.calculatedItems,
      subtotalCents: calculated.subtotalCents,
      discountCents: calculated.discountCents,
      totalCents: calculated.totalCents,
      status: input.status === 'convertido' ? existing.status : input.status,
    };
    quotes[existingIndex] = updated;
    saveCollection(getStorageKeys().quotes, quotes);
    return updated;
  }

  const created: Quote = {
    id: generateId('quote'),
    code: formatSequentialCode(
      'ORC',
      quotes.map((q) => q.code),
    ),
    customerName,
    items: structuredClone(input.items),
    calculatedItems: calculated.calculatedItems,
    subtotalCents: calculated.subtotalCents,
    discountCents: calculated.discountCents,
    totalCents: calculated.totalCents,
    status: input.status === 'convertido' ? 'rascunho' : input.status,
    createdAt: now,
  };

  quotes.unshift(created);
  saveCollection(getStorageKeys().quotes, quotes);
  return created;
}

export async function updateQuoteStatus(id: string, status: QuoteStatus): Promise<Quote> {
  const quotes = loadCollection<Quote>(getStorageKeys().quotes, getQuotesSeed);
  const index = quotes.findIndex((q) => q.id === id);
  if (index === -1) {
    throw new DomainValidationError(`Orçamento não encontrado: ${id}.`);
  }
  if (quotes[index].status === 'convertido' && status !== 'convertido') {
    throw new DomainValidationError('Orçamento já convertido não pode mudar de status.');
  }

  quotes[index] = {
    ...quotes[index],
    status,
  };
  saveCollection(getStorageKeys().quotes, quotes);
  return quotes[index];
}

export async function listSales(): Promise<Sale[]> {
  return loadCollection<Sale>(getStorageKeys().sales, getSalesSeed);
}

export interface CreateSaleInput {
  quoteId?: string;
  customerName: string;
  items: SaleItem[];
  discountCents: number;
  paymentMethod: PaymentMethod;
  payments?: SalePaymentEntry[];
  autoDeductStock: boolean;
}

export async function createSale(
  input: CreateSaleInput,
): Promise<{ sale: Sale; lowStockAlerts: StockItem[] }> {
  const customerName = input.customerName.trim();
  if (!customerName) {
    throw new DomainValidationError('Nome do cliente é obrigatório na venda.');
  }
  if (input.items.length === 0) {
    throw new DomainValidationError('A venda precisa ter pelo menos 1 item.');
  }
  if (!Number.isInteger(input.discountCents) || input.discountCents < 0) {
    throw new DomainValidationError('Desconto deve ser um inteiro maior ou igual a zero.');
  }

  let subtotalCents = 0;
  for (const item of input.items) {
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      throw new DomainValidationError('Quantidade do item de venda deve ser maior que zero.');
    }
    if (!Number.isInteger(item.unitPriceCents) || item.unitPriceCents < 0) {
      throw new DomainValidationError('Preço unitário inválido no item de venda.');
    }
    if (!Number.isInteger(item.totalCents) || item.totalCents < 0) {
      throw new DomainValidationError('Total inválido no item de venda.');
    }
    subtotalCents += item.totalCents;
  }

  if (input.discountCents > subtotalCents) {
    throw new DomainValidationError('Desconto não pode ser maior que o subtotal da venda.');
  }

  const quotes = loadCollection<Quote>(getStorageKeys().quotes, getQuotesSeed);
  let quoteIndex = -1;
  if (input.quoteId) {
    quoteIndex = quotes.findIndex((q) => q.id === input.quoteId);
    if (quoteIndex === -1) {
      throw new DomainValidationError(`Orçamento vinculado não encontrado: ${input.quoteId}.`);
    }
    if (quotes[quoteIndex].status === 'convertido') {
      throw new DomainValidationError('Este orçamento já foi convertido em venda.');
    }
  }

  const sales = loadCollection<Sale>(getStorageKeys().sales, getSalesSeed);
  const now = new Date().toISOString();
  const totalCents = subtotalCents - input.discountCents;

  let normalizedPayments: SalePaymentEntry[];
  if (input.payments && input.payments.length > 0) {
    if (input.payments.length > 2) {
      throw new DomainValidationError('São permitidas no máximo 2 formas de pagamento.');
    }
    let paymentSum = 0;
    normalizedPayments = input.payments.map((entry) => {
      if (!Number.isInteger(entry.amountCents) || entry.amountCents <= 0) {
        throw new DomainValidationError('Cada forma de pagamento deve ter valor maior que zero.');
      }
      if (entry.method === 'cartao_credito' && entry.installments !== undefined) {
        if (!Number.isInteger(entry.installments) || entry.installments < 1 || entry.installments > 12) {
          throw new DomainValidationError('Número de parcelas deve estar entre 1 e 12.');
        }
      }
      paymentSum += entry.amountCents;
      return {
        method: entry.method,
        amountCents: entry.amountCents,
        installments:
          entry.method === 'cartao_credito' ? (entry.installments ?? 1) : undefined,
      };
    });

    if (paymentSum !== totalCents) {
      throw new DomainValidationError(
        'A soma das formas de pagamento deve ser igual ao total da venda.',
      );
    }
  } else {
    normalizedPayments = [
      {
        method: input.paymentMethod,
        amountCents: totalCents,
        installments: input.paymentMethod === 'cartao_credito' ? 1 : undefined,
      },
    ];
  }

  const sale: Sale = {
    id: generateId('sale'),
    code: formatSequentialCode(
      'VND',
      sales.map((s) => s.code),
    ),
    quoteId: input.quoteId,
    customerName,
    items: structuredClone(input.items),
    discountCents: input.discountCents,
    totalCents,
    paymentMethod: normalizedPayments[0].method,
    payments: normalizedPayments,
    autoDeductStock: input.autoDeductStock,
    createdAt: now,
  };

  sales.unshift(sale);
  saveCollection(getStorageKeys().sales, sales);

  if (quoteIndex !== -1) {
    quotes[quoteIndex] = {
      ...quotes[quoteIndex],
      status: 'convertido',
    };
    saveCollection(getStorageKeys().quotes, quotes);
  }

  const lowStockAlerts: StockItem[] = [];
  if (input.autoDeductStock) {
    const stock = loadCollection<StockItem>(getStorageKeys().stock, getStockSeed);
    const alertedIds = new Set<string>();

    for (const saleItem of input.items) {
      if (!saleItem.stockItemId || !saleItem.stockUnitsToDeduct || saleItem.stockUnitsToDeduct <= 0) {
        continue;
      }
      const stockIndex = stock.findIndex((s) => s.id === saleItem.stockItemId);
      if (stockIndex === -1) {
        continue;
      }

      const nextQuantity = Math.max(
        0,
        Number((stock[stockIndex].quantity - saleItem.stockUnitsToDeduct).toFixed(4)),
      );
      stock[stockIndex] = {
        ...stock[stockIndex],
        quantity: nextQuantity,
        updatedAt: now,
      };

      if (nextQuantity <= stock[stockIndex].minQuantity) {
        alertedIds.add(stock[stockIndex].id);
      }
    }

    saveCollection(getStorageKeys().stock, stock);
    for (const item of stock) {
      if (alertedIds.has(item.id)) {
        lowStockAlerts.push(item);
      }
    }
  }

  const cashFlow = loadCollection<CashFlowEntry>(
    getStorageKeys().cashFlow,
    getCashFlowSeed,
  );
  cashFlow.unshift({
    id: generateId('cf'),
    type: 'entrada',
    category: 'Venda PDV',
    description: `Venda ${sale.code} — ${sale.customerName}`,
    amountCents: sale.totalCents,
    saleId: sale.id,
    createdAt: now,
  });
  saveCollection(getStorageKeys().cashFlow, cashFlow);

  return { sale, lowStockAlerts };
}

export async function listStock(): Promise<StockItem[]> {
  return loadCollection<StockItem>(getStorageKeys().stock, getStockSeed);
}

export interface CreateStockItemInput {
  sku?: string;
  name: string;
  category: StockCategory;
  unit: StockItem['unit'];
  quantity: number;
  minQuantity: number;
  thicknessMm?: GlassThicknessMm;
  sheetPriceCents?: number;
  unitPriceCents?: number;
}

const SKU_PREFIX_BY_CATEGORY: Record<StockCategory, string> = {
  chapa: 'CHP',
  ferragem: 'FRG',
  acessorio: 'ACC',
};

export async function createStockItem(input: CreateStockItemInput): Promise<StockItem> {
  const name = input.name.trim();
  if (!name) {
    throw new DomainValidationError('Informe o nome do produto.');
  }
  if (!Number.isFinite(input.quantity) || input.quantity < 0) {
    throw new DomainValidationError('A quantidade inicial deve ser maior ou igual a zero.');
  }
  if (!Number.isFinite(input.minQuantity) || input.minQuantity < 0) {
    throw new DomainValidationError('O estoque mínimo deve ser maior ou igual a zero.');
  }

  const stock = loadCollection<StockItem>(getStorageKeys().stock, getStockSeed);
  const rawSku = input.sku?.trim().toUpperCase() ?? '';
  const sku =
    rawSku ||
    formatSequentialCode(
      SKU_PREFIX_BY_CATEGORY[input.category],
      stock.filter((s) => s.category === input.category).map((s) => s.sku),
    );

  if (stock.some((s) => s.sku.toUpperCase() === sku)) {
    throw new DomainValidationError(`Já existe um produto cadastrado com o código ${sku}.`);
  }

  const created: StockItem = {
    id: generateId('stock'),
    sku,
    name,
    category: input.category,
    unit: input.unit,
    quantity: Number(input.quantity.toFixed(4)),
    minQuantity: Number(input.minQuantity.toFixed(4)),
    thicknessMm: input.category === 'chapa' ? (input.thicknessMm ?? 8) : undefined,
    sheetPriceCents:
      input.category === 'chapa' && input.sheetPriceCents && input.sheetPriceCents > 0
        ? input.sheetPriceCents
        : undefined,
    unitPriceCents:
      input.category !== 'chapa' && input.unitPriceCents && input.unitPriceCents > 0
        ? input.unitPriceCents
        : undefined,
    updatedAt: new Date().toISOString(),
  };

  stock.unshift(created);
  saveCollection(getStorageKeys().stock, stock);
  return created;
}

export async function deleteStockItem(id: string): Promise<void> {
  const stock = loadCollection<StockItem>(getStorageKeys().stock, getStockSeed);
  const next = stock.filter((s) => s.id !== id);
  if (next.length === stock.length) {
    throw new DomainValidationError(`Item de estoque não encontrado: ${id}.`);
  }
  saveCollection(getStorageKeys().stock, next);
}

export async function renameStockItem(id: string, name: string): Promise<StockItem> {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new DomainValidationError('O nome do produto não pode ficar vazio.');
  }

  const stock = loadCollection<StockItem>(getStorageKeys().stock, getStockSeed);
  const index = stock.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new DomainValidationError(`Item de estoque não encontrado: ${id}.`);
  }

  stock[index] = {
    ...stock[index],
    name: trimmed,
    updatedAt: new Date().toISOString(),
  };
  saveCollection(getStorageKeys().stock, stock);
  return stock[index];
}

export async function adjustStock(
  id: string,
  delta: number,
  reason: string,
): Promise<StockItem> {
  if (!Number.isFinite(delta) || delta === 0) {
    throw new DomainValidationError('A variação de estoque deve ser um número diferente de zero.');
  }
  if (!reason.trim()) {
    throw new DomainValidationError('Informe o motivo do ajuste de estoque.');
  }

  const stock = loadCollection<StockItem>(getStorageKeys().stock, getStockSeed);
  const index = stock.findIndex((s) => s.id === id);
  if (index === -1) {
    throw new DomainValidationError(`Item de estoque não encontrado: ${id}.`);
  }

  const nextQuantity = Number((stock[index].quantity + delta).toFixed(4));
  if (nextQuantity < 0) {
    throw new DomainValidationError(
      `Estoque insuficiente para ajuste: ${stock[index].name} ficaria negativo.`,
    );
  }

  stock[index] = {
    ...stock[index],
    quantity: nextQuantity,
    updatedAt: new Date().toISOString(),
  };
  saveCollection(getStorageKeys().stock, stock);
  return stock[index];
}

export async function listCashFlow(): Promise<CashFlowEntry[]> {
  return loadCollection<CashFlowEntry>(getStorageKeys().cashFlow, getCashFlowSeed);
}

export async function addCashFlowEntry(
  input: Omit<CashFlowEntry, 'id' | 'createdAt'>,
): Promise<CashFlowEntry> {
  if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
    throw new DomainValidationError('O valor do lançamento deve ser maior que zero.');
  }
  if (!input.category.trim()) {
    throw new DomainValidationError('A categoria do lançamento é obrigatória.');
  }
  if (!input.description.trim()) {
    throw new DomainValidationError('A descrição do lançamento é obrigatória.');
  }

  const cashFlow = loadCollection<CashFlowEntry>(
    getStorageKeys().cashFlow,
    getCashFlowSeed,
  );
  const entry: CashFlowEntry = {
    id: generateId('cf'),
    type: input.type,
    category: input.category.trim(),
    description: input.description.trim(),
    amountCents: input.amountCents,
    saleId: input.saleId,
    createdAt: new Date().toISOString(),
  };

  cashFlow.unshift(entry);
  saveCollection(getStorageKeys().cashFlow, cashFlow);
  return entry;
}

export async function getFinancialSummary(): Promise<FinancialSummary> {
  const cashFlow = loadCollection<CashFlowEntry>(
    getStorageKeys().cashFlow,
    getCashFlowSeed,
  );

  let totalInCents = 0;
  let totalOutCents = 0;
  for (const entry of cashFlow) {
    if (entry.type === 'entrada') {
      totalInCents += entry.amountCents;
    } else {
      totalOutCents += entry.amountCents;
    }
  }

  return {
    totalInCents,
    totalOutCents,
    balanceCents: totalInCents - totalOutCents,
  };
}

export async function resetDemoData(): Promise<void> {
  try {
    if (typeof globalThis.localStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < globalThis.localStorage.length; i += 1) {
        const key = globalThis.localStorage.key(i);
        if (key && key.startsWith(STORAGE_PREFIX)) {
          keysToRemove.push(key);
        }
      }
      for (const key of keysToRemove) {
        globalThis.localStorage.removeItem(key);
      }
    }
  } catch {
    // Ignore storage errors
  }
  memoryFallback.clear();

  saveCollection(getStorageKeys().quotes, getQuotesSeed());
  saveCollection(getStorageKeys().sales, getSalesSeed());
  saveCollection(getStorageKeys().stock, getStockSeed());
  saveCollection(getStorageKeys().cashFlow, getCashFlowSeed());
}
