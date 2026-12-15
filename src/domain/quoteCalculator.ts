import {
  Catalog,
  DomainValidationError,
  GlassCatalogItem,
  HardwareCatalogItem,
  Quote,
  QuoteItemCalculated,
  QuoteItemInput,
  SaleItem,
} from './types';

const MAX_DIMENSION_MM = 10_000;
const MM2_PER_M2 = 1_000_000;

export interface CalculateQuoteInput {
  items: QuoteItemInput[];
  discountCents: number;
  allowEmptyItems?: boolean;
}

export interface CalculateQuoteResult {
  calculatedItems: QuoteItemCalculated[];
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
}

function assertPositiveInteger(value: number, fieldName: string, max?: number): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new DomainValidationError(`${fieldName} deve ser um número inteiro maior que zero.`);
  }
  if (max !== undefined && value > max) {
    throw new DomainValidationError(`${fieldName} não pode ultrapassar ${max}.`);
  }
}

function assertNonNegativeInteger(value: number, fieldName: string): void {
  if (!Number.isInteger(value) || value < 0) {
    throw new DomainValidationError(`${fieldName} deve ser um número inteiro maior ou igual a zero.`);
  }
}

function calculateQuoteItem(
  item: QuoteItemInput,
  glassesById: Map<string, GlassCatalogItem>,
  hardwareById: Map<string, HardwareCatalogItem>,
): QuoteItemCalculated {
  const glass = glassesById.get(item.glassId);
  if (!glass) {
    throw new DomainValidationError(`Vidro não encontrado no catálogo: ${item.glassId}.`);
  }

  assertPositiveInteger(item.widthMm, 'Largura (mm)', MAX_DIMENSION_MM);
  assertPositiveInteger(item.heightMm, 'Altura (mm)', MAX_DIMENSION_MM);
  assertPositiveInteger(item.quantity, 'Quantidade');

  const realAreaM2 = (item.widthMm * item.heightMm) / MM2_PER_M2;
  const minAreaM2 = glass.minAreaM2 ?? 0;
  const chargeableAreaM2 = Math.max(realAreaM2, minAreaM2);
  const unitGlassCents = Math.round(chargeableAreaM2 * glass.pricePerM2Cents);

  let unitHardwareCents = 0;
  for (const hwInput of item.hardware) {
    assertPositiveInteger(hwInput.quantity, 'Quantidade de ferragem');
    const catalogHw = hardwareById.get(hwInput.hardwareId);
    if (!catalogHw) {
      throw new DomainValidationError(`Ferragem não encontrada no catálogo: ${hwInput.hardwareId}.`);
    }
    unitHardwareCents += hwInput.quantity * catalogHw.unitPriceCents;
  }

  const unitTotalCents = unitGlassCents + unitHardwareCents;
  const lineTotalCents = unitTotalCents * item.quantity;

  return {
    id: item.id,
    preset: item.preset,
    glassName: glass.name,
    thicknessMm: glass.thicknessMm,
    widthMm: item.widthMm,
    heightMm: item.heightMm,
    quantity: item.quantity,
    realAreaM2,
    chargeableAreaM2,
    unitGlassCents,
    unitHardwareCents,
    unitTotalCents,
    lineTotalCents,
  };
}

export function calculateQuote(
  input: CalculateQuoteInput,
  catalog: Catalog,
): CalculateQuoteResult {
  const allowEmpty = input.allowEmptyItems ?? true;
  if (!allowEmpty && input.items.length === 0) {
    throw new DomainValidationError('O orçamento precisa ter pelo menos 1 item.');
  }

  assertNonNegativeInteger(input.discountCents, 'Desconto (centavos)');

  const glassesById = new Map(catalog.glasses.map((g) => [g.id, g]));
  const hardwareById = new Map(catalog.hardware.map((h) => [h.id, h]));

  const calculatedItems = input.items.map((item) =>
    calculateQuoteItem(item, glassesById, hardwareById),
  );

  const subtotalCents = calculatedItems.reduce((sum, item) => sum + item.lineTotalCents, 0);

  if (input.discountCents > subtotalCents) {
    throw new DomainValidationError('O desconto não pode ser maior que o subtotal do orçamento.');
  }

  const totalCents = subtotalCents - input.discountCents;

  return {
    calculatedItems,
    subtotalCents,
    discountCents: input.discountCents,
    totalCents,
  };
}

export function buildSaleItemsFromQuote(quote: Quote, catalog: Catalog): SaleItem[] {
  const glassesById = new Map(catalog.glasses.map((g) => [g.id, g]));
  const hardwareById = new Map(catalog.hardware.map((h) => [h.id, h]));

  const saleItems: SaleItem[] = [];

  for (let index = 0; index < quote.items.length; index += 1) {
    const rawItem = quote.items[index];
    const calcItem = quote.calculatedItems[index];
    const glass = glassesById.get(rawItem.glassId);

    if (!calcItem || !glass) {
      throw new DomainValidationError(`Item ${rawItem.id} inválido para conversão em venda.`);
    }

    saleItems.push({
      description: `${calcItem.glassName} ${calcItem.thicknessMm}mm (${calcItem.widthMm}x${calcItem.heightMm}mm)`,
      quantity: calcItem.quantity,
      unitPriceCents: calcItem.unitGlassCents,
      totalCents: calcItem.unitGlassCents * calcItem.quantity,
      stockItemId: glass.stockItemId,
      stockUnitsToDeduct: calcItem.chargeableAreaM2 * calcItem.quantity,
    });

    for (const hwInput of rawItem.hardware) {
      const catalogHw = hardwareById.get(hwInput.hardwareId);
      if (!catalogHw) {
        throw new DomainValidationError(`Ferragem não encontrada no catálogo: ${hwInput.hardwareId}.`);
      }
      const totalHwQuantity = hwInput.quantity * calcItem.quantity;
      saleItems.push({
        description: catalogHw.name,
        quantity: totalHwQuantity,
        unitPriceCents: catalogHw.unitPriceCents,
        totalCents: catalogHw.unitPriceCents * totalHwQuantity,
        stockItemId: catalogHw.stockItemId,
        stockUnitsToDeduct: totalHwQuantity,
      });
    }
  }

  return saleItems;
}
