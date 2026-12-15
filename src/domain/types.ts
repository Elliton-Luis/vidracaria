export type GlassThicknessMm = 4 | 6 | 8 | 10 | 12;

export type AssemblyPreset = 'chapa' | 'janela' | 'porta' | 'box' | 'espelho';

export interface GlassCatalogItem {
  id: string;
  name: string;
  thicknessMm: GlassThicknessMm;
  /** Preço da chapa inteira de 6 m² em centavos. Quando informado, m² = (sheetPriceCents * 2) / 6. */
  sheetPriceCents?: number;
  pricePerM2Cents: number;
  minAreaM2?: number;
  stockItemId?: string;
}

export interface HardwareCatalogItem {
  id: string;
  name: string;
  unit: string;
  unitPriceCents: number;
  stockItemId?: string;
}

export interface Catalog {
  glasses: GlassCatalogItem[];
  hardware: HardwareCatalogItem[];
}

export interface QuoteHardwareInput {
  hardwareId: string;
  quantity: number;
}

export interface QuoteItemInput {
  id: string;
  preset: AssemblyPreset;
  glassId: string;
  widthMm: number;
  heightMm: number;
  quantity: number;
  hardware: QuoteHardwareInput[];
  notes?: string;
}

export interface QuoteItemCalculated {
  id: string;
  preset: AssemblyPreset;
  glassName: string;
  thicknessMm: GlassThicknessMm;
  widthMm: number;
  heightMm: number;
  quantity: number;
  realAreaM2: number;
  chargeableAreaM2: number;
  effectivePricePerM2Cents: number;
  sheetsPerUnit: number;
  totalSheetsRequired: number;
  exceedsSingleSheet: boolean;
  unitGlassCents: number;
  unitHardwareCents: number;
  unitTotalCents: number;
  lineTotalCents: number;
}

export type QuoteStatus = 'rascunho' | 'aprovado' | 'convertido';

export interface Quote {
  id: string;
  code: string;
  customerName: string;
  items: QuoteItemInput[];
  calculatedItems: QuoteItemCalculated[];
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  status: QuoteStatus;
  createdAt: string;
}

export type PaymentMethod = 'dinheiro' | 'pix' | 'cartao_debito' | 'cartao_credito';

export interface SalePaymentEntry {
  method: PaymentMethod;
  amountCents: number;
  installments?: number;
}

export interface SaleItem {
  description: string;
  quantity: number;
  unitPriceCents: number;
  totalCents: number;
  stockItemId?: string;
  stockUnitsToDeduct?: number;
}

export interface Sale {
  id: string;
  code: string;
  quoteId?: string;
  customerName: string;
  items: SaleItem[];
  discountCents: number;
  totalCents: number;
  paymentMethod: PaymentMethod;
  payments?: SalePaymentEntry[];
  autoDeductStock: boolean;
  createdAt: string;
}

export type StockCategory = 'chapa' | 'ferragem' | 'acessorio';

export interface StockItem {
  id: string;
  sku: string;
  name: string;
  category: StockCategory;
  unit: 'm2' | 'un' | 'kit' | 'm';
  quantity: number;
  minQuantity: number;
  thicknessMm?: GlassThicknessMm;
  sheetPriceCents?: number;
  unitPriceCents?: number;
  updatedAt: string;
}

export type CashFlowType = 'entrada' | 'saida';

export interface CashFlowEntry {
  id: string;
  type: CashFlowType;
  category: string;
  description: string;
  amountCents: number;
  saleId?: string;
  createdAt: string;
}

export interface FinancialSummary {
  totalInCents: number;
  totalOutCents: number;
  balanceCents: number;
}

export class DomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainValidationError';
  }
}
