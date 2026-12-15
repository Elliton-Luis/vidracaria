import {
  AlertTriangle,
  Check,
  CreditCard,
  Plus,
  Receipt,
  ShoppingCart,
  Split,
  Trash2,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from '../components/ui/alert';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label, Select } from '../components/ui/input';
import {
  formatCentsToBrl,
  formatDateTimePtBr,
  parseBrlInputToCents,
} from '../domain/formatters';
import { buildSaleItemsFromQuote } from '../domain/quoteCalculator';
import {
  Catalog,
  PaymentMethod,
  Quote,
  Sale,
  SaleItem,
  SalePaymentEntry,
  StockItem,
} from '../domain/types';
import { cn } from '../lib/cn';
import { CreateSaleInput } from '../services/api';

export interface PosDraft {
  quoteId?: string;
  customerName: string;
  items: SaleItem[];
  discountCents: number;
}

interface PosPageProps {
  catalog: Catalog;
  quotes: Quote[];
  sales: Sale[];
  stock: StockItem[];
  initialDraft: PosDraft | null;
  onClearDraft: () => void;
  onCreateSale: (
    input: CreateSaleInput,
  ) => Promise<{ sale: Sale; lowStockAlerts: StockItem[] }>;
}

const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  dinheiro: 'Dinheiro',
  pix: 'PIX',
  cartao_debito: 'Cartão de Débito',
  cartao_credito: 'Cartão de Crédito',
};

const INSTALLMENT_OPTIONS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

function formatCentsForInput(cents: number): string {
  return (Math.max(0, cents) / 100).toFixed(2).replace('.', ',');
}

function formatPaymentSummaryBadge(sale: Sale): string {
  if (sale.payments && sale.payments.length > 1) {
    return '2 formas';
  }
  const first = sale.payments?.[0];
  if (first && first.method === 'cartao_credito' && first.installments && first.installments > 1) {
    return `Crédito ${first.installments}x`;
  }
  return PAYMENT_LABELS[sale.paymentMethod];
}

export function PosPage({
  catalog,
  quotes,
  sales,
  stock,
  initialDraft,
  onClearDraft,
  onCreateSale,
}: PosPageProps) {
  const [viewMode, setViewMode] = useState<'caixa' | 'historico'>('caixa');
  const [selectedSaleId, setSelectedSaleId] = useState<string | null>(sales[0]?.id ?? null);
  const [showDirectItemForm, setShowDirectItemForm] = useState(false);

  const [quoteId, setQuoteId] = useState<string | undefined>(undefined);
  const [customerName, setCustomerName] = useState('');
  const [items, setItems] = useState<SaleItem[]>([]);
  const [discountInput, setDiscountInput] = useState('0,00');

  // Single vs Dual payment state
  const [isSplitPayment, setIsSplitPayment] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [installments1, setInstallments1] = useState(1);
  const [firstPaymentInput, setFirstPaymentInput] = useState('');
  const [secondPaymentMethod, setSecondPaymentMethod] = useState<PaymentMethod>('cartao_credito');
  const [installments2, setInstallments2] = useState(3);

  const [autoDeductStock, setAutoDeductStock] = useState(true);

  const [directStockItemId, setDirectStockItemId] = useState('');
  const [directDescription, setDirectDescription] = useState('');
  const [directQty, setDirectQty] = useState('1');
  const [directPriceInput, setDirectPriceInput] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [lowStockAlerts, setLowStockAlerts] = useState<StockItem[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (sales.length === 0) {
      setSelectedSaleId(null);
      return;
    }
    if (!selectedSaleId || !sales.some((s) => s.id === selectedSaleId)) {
      setSelectedSaleId(sales[0].id);
    }
  }, [sales, selectedSaleId]);

  useEffect(() => {
    if (!initialDraft) {
      return;
    }
    setViewMode('caixa');
    setQuoteId(initialDraft.quoteId);
    setCustomerName(initialDraft.customerName);
    setItems(initialDraft.items);
    setDiscountInput(formatCentsForInput(initialDraft.discountCents));
    setError(null);
    setSuccessMsg(null);
    setLowStockAlerts([]);
    onClearDraft();
  }, [initialDraft, onClearDraft]);

  const selectedSale = useMemo(
    () => sales.find((s) => s.id === selectedSaleId) ?? sales[0] ?? null,
    [sales, selectedSaleId],
  );

  const availableQuotes = useMemo(
    () => quotes.filter((q) => q.status !== 'convertido'),
    [quotes],
  );

  const subtotalCents = useMemo(
    () => items.reduce((sum, item) => sum + item.totalCents, 0),
    [items],
  );

  const discountCents = parseBrlInputToCents(discountInput);
  const totalCents =
    discountCents >= 0 ? Math.max(0, subtotalCents - discountCents) : subtotalCents;

  // Split payment amounts
  const firstAmountCents = useMemo(() => {
    if (!isSplitPayment) return totalCents;
    const parsed = parseBrlInputToCents(firstPaymentInput);
    return parsed > 0 ? parsed : 0;
  }, [firstPaymentInput, isSplitPayment, totalCents]);

  const secondAmountCents = useMemo(() => {
    if (!isSplitPayment) return 0;
    return totalCents - firstAmountCents;
  }, [firstAmountCents, isSplitPayment, totalCents]);

  useEffect(() => {
    if (isSplitPayment && totalCents > 0 && parseBrlInputToCents(firstPaymentInput) <= 0) {
      setFirstPaymentInput(formatCentsForInput(Math.round(totalCents / 2)));
    }
  }, [firstPaymentInput, isSplitPayment, totalCents]);

  function handleEnableSplitPayment(enable: boolean) {
    setIsSplitPayment(enable);
    if (enable && totalCents > 0) {
      const half = Math.round(totalCents / 2);
      setFirstPaymentInput(formatCentsForInput(half));
    }
  }

  function handleSplitHalf() {
    if (totalCents <= 0) return;
    setFirstPaymentInput(formatCentsForInput(Math.round(totalCents / 2)));
  }

  function handleLoadQuote(selectedId: string) {
    setError(null);
    if (!selectedId) {
      return;
    }
    const found = availableQuotes.find((q) => q.id === selectedId);
    if (!found) {
      return;
    }
    setQuoteId(found.id);
    setCustomerName(found.customerName);
    setItems(buildSaleItemsFromQuote(found, catalog));
    setDiscountInput(formatCentsForInput(found.discountCents));
    if (isSplitPayment) {
      setFirstPaymentInput(formatCentsForInput(Math.round(found.totalCents / 2)));
    }
  }

  function handleSelectDirectStockItem(stockId: string) {
    setDirectStockItemId(stockId);
    if (!stockId) {
      return;
    }
    const foundStock = stock.find((s) => s.id === stockId);
    if (!foundStock) {
      return;
    }
    setDirectDescription(foundStock.name);

    // Suggest unit price from catalog if linked
    const linkedHw = catalog.hardware.find((h) => h.stockItemId === stockId);
    if (linkedHw) {
      setDirectPriceInput(formatCentsForInput(linkedHw.unitPriceCents));
      return;
    }
    const linkedGlass = catalog.glasses.find((g) => g.stockItemId === stockId);
    if (linkedGlass) {
      setDirectPriceInput(formatCentsForInput(linkedGlass.pricePerM2Cents));
    }
  }

  function handleAddDirectItem() {
    setError(null);
    const desc = directDescription.trim();
    const qty = Number(directQty.replace(',', '.'));
    const unitPriceCents = parseBrlInputToCents(directPriceInput);

    if (!desc) {
      setError('Informe a descrição do item avulso ou escolha um produto do estoque.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Quantidade deve ser maior que zero.');
      return;
    }
    if (unitPriceCents <= 0) {
      setError('Informe um valor unitário maior que zero.');
      return;
    }

    const totalItemCents = Math.round(unitPriceCents * qty);
    setItems((prev) => [
      ...prev,
      {
        description: desc,
        quantity: qty,
        unitPriceCents,
        totalCents: totalItemCents,
        stockItemId: directStockItemId || undefined,
        stockUnitsToDeduct: directStockItemId ? qty : undefined,
      },
    ]);
    setDirectStockItemId('');
    setDirectDescription('');
    setDirectQty('1');
    setDirectPriceInput('');
    setShowDirectItemForm(false);
  }

  function handleRemoveItem(index: number) {
    setItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function handleFinalizeSale() {
    setError(null);
    setSuccessMsg(null);
    setLowStockAlerts([]);

    if (!customerName.trim()) {
      setError('Informe o nome do cliente para concluir a venda.');
      return;
    }
    if (items.length === 0) {
      setError('Adicione pelo menos 1 item ou carregue um orçamento.');
      return;
    }
    if (discountCents < 0 || discountCents > subtotalCents) {
      setError('Desconto inválido ou maior que o subtotal.');
      return;
    }

    let payments: SalePaymentEntry[];
    if (isSplitPayment) {
      if (firstAmountCents <= 0 || secondAmountCents <= 0) {
        setError(
          'Nas duas formas de pagamento, ambos os valores devem ser maiores que zero e somar o total da venda.',
        );
        return;
      }
      payments = [
        {
          method: paymentMethod,
          amountCents: firstAmountCents,
          installments: paymentMethod === 'cartao_credito' ? installments1 : undefined,
        },
        {
          method: secondPaymentMethod,
          amountCents: secondAmountCents,
          installments: secondPaymentMethod === 'cartao_credito' ? installments2 : undefined,
        },
      ];
    } else {
      payments = [
        {
          method: paymentMethod,
          amountCents: totalCents,
          installments: paymentMethod === 'cartao_credito' ? installments1 : undefined,
        },
      ];
    }

    setIsSubmitting(true);
    try {
      const result = await onCreateSale({
        quoteId,
        customerName: customerName.trim(),
        items,
        discountCents,
        paymentMethod,
        payments,
        autoDeductStock,
      });
      setSuccessMsg(
        `Venda ${result.sale.code} registrada (${formatCentsToBrl(result.sale.totalCents)}).`,
      );
      setLowStockAlerts(result.lowStockAlerts);
      setSelectedSaleId(result.sale.id);
      setQuoteId(undefined);
      setCustomerName('');
      setItems([]);
      setDiscountInput('0,00');
      setFirstPaymentInput('');
      setIsSplitPayment(false);
      setInstallments1(1);
      setInstallments2(3);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao finalizar venda.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* CLEAN TOP BAR WITH VIEW SWITCHER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">PDV</h2>
          <p className="text-sm text-neutral-600">
            Feche vendas no caixa ou consulte o histórico recente.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border-2 border-neutral-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('caixa')}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all cursor-pointer',
              viewMode === 'caixa'
                ? 'bg-neutral-950 text-white shadow-xs'
                : 'text-neutral-700 hover:bg-neutral-100',
            )}
          >
            <ShoppingCart className="h-4 w-4" aria-hidden="true" />
            <span>Caixa</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('historico')}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all cursor-pointer',
              viewMode === 'historico'
                ? 'bg-neutral-950 text-white shadow-xs'
                : 'text-neutral-700 hover:bg-neutral-100',
            )}
          >
            <Receipt className="h-4 w-4" aria-hidden="true" />
            <span>Vendas Recentes</span>
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-xs font-bold tabular',
                viewMode === 'historico'
                  ? 'bg-white/20 text-white'
                  : 'bg-neutral-100 text-neutral-700',
              )}
            >
              {sales.length}
            </span>
          </button>
        </div>
      </div>

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}
      {successMsg && (
        <Alert variant="success" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <span>{successMsg}</span>
            {viewMode === 'caixa' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode('historico')}
                className="h-7 bg-white"
              >
                Ver vendas
              </Button>
            )}
          </div>
        </Alert>
      )}
      {lowStockAlerts.length > 0 && (
        <Alert variant="warning" role="status">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Estoque baixo após venda:</strong>{' '}
            {lowStockAlerts
              .map((item) => `${item.name} (${item.quantity} ${item.unit})`)
              .join(', ')}
          </div>
        </Alert>
      )}

      {viewMode === 'caixa' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <Card className="lg:col-span-6" aria-label="Itens da venda">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 border-b-2 border-neutral-100 pb-4">
              <CardTitle>Carrinho ({items.length})</CardTitle>
              <Button
                variant={showDirectItemForm ? 'default' : 'outline'}
                size="sm"
                onClick={() => setShowDirectItemForm((prev) => !prev)}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Item Avulso</span>
              </Button>
            </CardHeader>

            <CardContent className="space-y-4 pt-5">
              <div className="space-y-1.5">
                <Label htmlFor="pos-load-quote">Carregar Orçamento em Aberto</Label>
                <Select
                  id="pos-load-quote"
                  value={quoteId ?? ''}
                  onChange={(e) => handleLoadQuote(e.target.value)}
                >
                  <option value="">-- Selecionar orçamento aberto --</option>
                  {availableQuotes.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.code} — {q.customerName} ({formatCentsToBrl(q.totalCents)})
                    </option>
                  ))}
                </Select>
              </div>

              {showDirectItemForm && (
                <div className="rounded-2xl border-2 border-neutral-200 bg-neutral-50/70 p-4 space-y-3">
                  <div className="space-y-1">
                    <Label htmlFor="pos-stock-item">Escolher do Estoque (opcional)</Label>
                    <Select
                      id="pos-stock-item"
                      value={directStockItemId}
                      onChange={(e) => handleSelectDirectStockItem(e.target.value)}
                    >
                      <option value="">-- Item livre (digitar descrição abaixo) --</option>
                      {stock.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.sku} — {s.name} (disp: {s.quantity} {s.unit})
                        </option>
                      ))}
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor="pos-item-desc">Descrição</Label>
                      <Input
                        id="pos-item-desc"
                        type="text"
                        value={directDescription}
                        onChange={(e) => setDirectDescription(e.target.value)}
                        placeholder="Ex: Silicone Neutro"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="pos-item-qty">Qtd</Label>
                      <Input
                        id="pos-item-qty"
                        type="text"
                        inputMode="decimal"
                        className="tabular"
                        value={directQty}
                        onChange={(e) => setDirectQty(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="pos-item-price">Unitário (R$)</Label>
                      <Input
                        id="pos-item-price"
                        type="text"
                        inputMode="decimal"
                        className="tabular"
                        placeholder="32,00"
                        value={directPriceInput}
                        onChange={(e) => setDirectPriceInput(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-neutral-500">
                      {directStockItemId
                        ? 'Vinculado ao estoque: dará baixa automática na venda.'
                        : 'Item livre sem vínculo de estoque.'}
                    </span>
                    <Button size="sm" onClick={handleAddDirectItem}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Adicionar ao Carrinho</span>
                    </Button>
                  </div>
                </div>
              )}

              {items.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50/70 p-5 text-center text-xs text-neutral-500">
                  Carregue um orçamento acima ou clique em <strong>Item Avulso</strong>.
                </p>
              ) : (
                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div
                      key={`${item.description}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-neutral-200 bg-white px-3.5 py-2.5"
                    >
                      <div>
                        <div className="text-sm font-bold text-neutral-950">{item.description}</div>
                        <div className="text-xs text-neutral-500 tabular">
                          {item.quantity}x {formatCentsToBrl(item.unitPriceCents)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold tabular">
                          {formatCentsToBrl(item.totalCents)}
                        </span>
                        <Button
                          variant="destructive"
                          size="icon"
                          className="h-8 w-8 rounded-lg"
                          aria-label="Remover item"
                          onClick={() => handleRemoveItem(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card
            className="lg:col-span-6 border-neutral-300/90 bg-white"
            aria-label="Fechamento da venda"
          >
            <CardHeader className="border-b-2 border-neutral-100 pb-4">
              <CardTitle>Fechamento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="pos-customer">Cliente</Label>
                  <Input
                    id="pos-customer"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nome do cliente ou Balcão"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pos-discount">Desconto (R$)</Label>
                  <Input
                    id="pos-discount"
                    type="text"
                    inputMode="decimal"
                    className="tabular"
                    value={discountInput}
                    onChange={(e) => setDiscountInput(e.target.value)}
                  />
                </div>
              </div>

              {/* PAYMENT SECTION: 1 FORMA vs DUAS FORMAS DE PAGAMENTO */}
              <div className="space-y-3 rounded-2xl border-2 border-neutral-200 bg-neutral-50/60 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label className="inline-flex items-center gap-1.5">
                    <CreditCard className="h-3.5 w-3.5 text-neutral-600" aria-hidden="true" />
                    <span>Pagamento</span>
                  </Label>
                  <div
                    className="inline-flex rounded-xl border-2 border-neutral-200 bg-white p-0.5"
                    role="group"
                    aria-label="Modo de pagamento"
                  >
                    <button
                      type="button"
                      onClick={() => handleEnableSplitPayment(false)}
                      className={cn(
                        'rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer',
                        !isSplitPayment
                          ? 'bg-neutral-950 text-white'
                          : 'text-neutral-600 hover:text-neutral-950',
                      )}
                    >
                      1 forma
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEnableSplitPayment(true)}
                      className={cn(
                        'inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer',
                        isSplitPayment
                          ? 'bg-neutral-950 text-white'
                          : 'text-neutral-600 hover:text-neutral-950',
                      )}
                    >
                      <Split className="h-3 w-3" aria-hidden="true" />
                      <span>Duas formas de pagamento</span>
                    </button>
                  </div>
                </div>

                {!isSplitPayment ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div
                      className={cn(
                        'space-y-1.5',
                        paymentMethod !== 'cartao_credito' && 'sm:col-span-2',
                      )}
                    >
                      <Label htmlFor="pos-payment">Forma de Pagamento</Label>
                      <Select
                        id="pos-payment"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                      >
                        <option value="pix">PIX</option>
                        <option value="dinheiro">Dinheiro</option>
                        <option value="cartao_debito">Cartão de Débito</option>
                        <option value="cartao_credito">Cartão de Crédito</option>
                      </Select>
                    </div>

                    {paymentMethod === 'cartao_credito' && (
                      <div className="space-y-1.5">
                        <Label htmlFor="pos-installments-1">Parcelas</Label>
                        <Select
                          id="pos-installments-1"
                          value={installments1}
                          onChange={(e) => setInstallments1(Number(e.target.value))}
                        >
                          {INSTALLMENT_OPTIONS.map((n) => (
                            <option key={n} value={n}>
                              {n === 1
                                ? `1x à vista (${formatCentsToBrl(totalCents)})`
                                : `${n}x de ${formatCentsToBrl(Math.round(totalCents / n))}`}
                            </option>
                          ))}
                        </Select>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* 1ª FORMA */}
                    <div className="rounded-xl border-2 border-neutral-200 bg-white p-3 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wide text-neutral-700">
                          1ª Forma de Pagamento (máx. 2 métodos)
                        </span>
                        <button
                          type="button"
                          onClick={handleSplitHalf}
                          className="text-[11px] font-bold text-neutral-600 underline hover:text-neutral-950 cursor-pointer"
                        >
                          Dividir 50% / 50%
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label htmlFor="pos-payment-1">Forma</Label>
                          <Select
                            id="pos-payment-1"
                            value={paymentMethod}
                            onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                          >
                            <option value="pix">PIX</option>
                            <option value="dinheiro">Dinheiro</option>
                            <option value="cartao_debito">Cartão de Débito</option>
                            <option value="cartao_credito">Cartão de Crédito</option>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="pos-amount-1">Valor (R$)</Label>
                          <Input
                            id="pos-amount-1"
                            type="text"
                            inputMode="decimal"
                            className="tabular"
                            placeholder="0,00"
                            value={firstPaymentInput}
                            onChange={(e) => setFirstPaymentInput(e.target.value)}
                          />
                        </div>
                      </div>
                      {paymentMethod === 'cartao_credito' && (
                        <div className="space-y-1">
                          <Label htmlFor="pos-split-installments-1">Parcelas (1ª forma)</Label>
                          <Select
                            id="pos-split-installments-1"
                            value={installments1}
                            onChange={(e) => setInstallments1(Number(e.target.value))}
                          >
                            {INSTALLMENT_OPTIONS.map((n) => (
                              <option key={n} value={n}>
                                {n === 1
                                  ? `1x à vista (${formatCentsToBrl(firstAmountCents)})`
                                  : `${n}x de ${formatCentsToBrl(Math.round(firstAmountCents / n))}`}
                              </option>
                            ))}
                          </Select>
                        </div>
                      )}
                    </div>

                    {/* 2ª FORMA */}
                    <div className="rounded-xl border-2 border-neutral-200 bg-white p-3 space-y-2.5">
                      <span className="block text-xs font-bold uppercase tracking-wide text-neutral-700">
                        2ª Forma de Pagamento (Restante)
                      </span>
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="space-y-1">
                          <Label htmlFor="pos-payment-2">Forma</Label>
                          <Select
                            id="pos-payment-2"
                            value={secondPaymentMethod}
                            onChange={(e) =>
                              setSecondPaymentMethod(e.target.value as PaymentMethod)
                            }
                          >
                            <option value="cartao_credito">Cartão de Crédito</option>
                            <option value="pix">PIX</option>
                            <option value="dinheiro">Dinheiro</option>
                            <option value="cartao_debito">Cartão de Débito</option>
                          </Select>
                        </div>
                        <div className="space-y-1">
                          <Label>Valor Restante</Label>
                          <div
                            className={cn(
                              'flex h-10 items-center rounded-xl border-2 px-3 text-sm font-extrabold tabular',
                              secondAmountCents > 0
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                : 'border-red-200 bg-red-50 text-red-700',
                            )}
                          >
                            {formatCentsToBrl(secondAmountCents)}
                          </div>
                        </div>
                      </div>
                      {secondPaymentMethod === 'cartao_credito' && (
                        <div className="space-y-1">
                          <Label htmlFor="pos-split-installments-2">Parcelas (2ª forma)</Label>
                          <Select
                            id="pos-split-installments-2"
                            value={installments2}
                            onChange={(e) => setInstallments2(Number(e.target.value))}
                          >
                            {INSTALLMENT_OPTIONS.map((n) => (
                              <option key={n} value={n}>
                                {n === 1
                                  ? `1x à vista (${formatCentsToBrl(Math.max(0, secondAmountCents))})`
                                  : `${n}x de ${formatCentsToBrl(
                                      Math.round(Math.max(0, secondAmountCents) / n),
                                    )}`}
                              </option>
                            ))}
                          </Select>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-neutral-800 cursor-pointer">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-neutral-950"
                  checked={autoDeductStock}
                  onChange={(e) => setAutoDeductStock(e.target.checked)}
                />
                <span>Dar baixa automática no estoque</span>
              </label>

              <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50/80 p-3.5 space-y-1.5 text-sm tabular">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Subtotal</span>
                  <span className="font-semibold">{formatCentsToBrl(subtotalCents)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Desconto</span>
                  <span className="font-semibold text-neutral-700">
                    -{formatCentsToBrl(discountCents >= 0 ? discountCents : 0)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-neutral-200 pt-2 mt-1">
                  <strong className="text-base text-neutral-950">Total</strong>
                  <span className="text-2xl font-extrabold tracking-tight text-neutral-950">
                    {formatCentsToBrl(totalCents)}
                  </span>
                </div>
              </div>

              <Button
                className="w-full h-11"
                disabled={isSubmitting || items.length === 0}
                onClick={handleFinalizeSale}
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Registrando...' : 'Finalizar Venda'}</span>
              </Button>
            </CardContent>
          </Card>
        </div>
      ) : sales.length === 0 ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm text-neutral-600">Nenhuma venda registrada ainda.</p>
          <div>
            <Button onClick={() => setViewMode('caixa')}>
              <ShoppingCart className="h-4 w-4" aria-hidden="true" />
              <span>Abrir Caixa</span>
            </Button>
          </div>
        </Card>
      ) : (
        /* MASTER-DETAIL: SELECTION BUTTONS LEFT, SELECTED SALE RIGHT */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div
            className="lg:col-span-5 space-y-2"
            role="listbox"
            aria-label="Lista de vendas recentes"
          >
            {sales.map((sale) => {
              const isSelected = selectedSale?.id === sale.id;
              return (
                <button
                  key={sale.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => setSelectedSaleId(sale.id)}
                  className={cn(
                    'w-full flex items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer',
                    isSelected
                      ? 'border-neutral-950 bg-white shadow-sm'
                      : 'border-neutral-200/90 bg-white/80 hover:border-neutral-400 hover:bg-white',
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-neutral-500">
                        {sale.code}
                      </span>
                      <Badge variant="neutral">{formatPaymentSummaryBadge(sale)}</Badge>
                    </div>
                    <div className="mt-1 truncate text-sm font-bold text-neutral-950">
                      {sale.customerName}
                    </div>
                    <div className="text-xs text-neutral-500 tabular">
                      {formatDateTimePtBr(sale.createdAt)}
                    </div>
                  </div>
                  <div className="text-base font-extrabold text-neutral-950 tabular shrink-0">
                    {formatCentsToBrl(sale.totalCents)}
                  </div>
                </button>
              );
            })}
          </div>

          {selectedSale && (
            <Card className="lg:col-span-7 lg:sticky lg:top-24 border-neutral-300/90">
              <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 border-b-2 border-neutral-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-neutral-500">
                      {selectedSale.code}
                    </span>
                    <Badge variant="success">{formatPaymentSummaryBadge(selectedSale)}</Badge>
                    {selectedSale.autoDeductStock && (
                      <Badge variant="info">Estoque baixado</Badge>
                    )}
                  </div>
                  <CardTitle className="mt-1 text-xl">{selectedSale.customerName}</CardTitle>
                  <p className="text-xs text-neutral-500 tabular">
                    Registrada em {formatDateTimePtBr(selectedSale.createdAt)}
                  </p>
                </div>
                <div className="text-right tabular">
                  <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Total
                  </span>
                  <div className="text-2xl font-extrabold text-neutral-950">
                    {formatCentsToBrl(selectedSale.totalCents)}
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4 pt-5">
                {/* PAYMENT BREAKDOWN */}
                <div className="space-y-2">
                  <Label>
                    {selectedSale.payments && selectedSale.payments.length > 1
                      ? 'Formas de Pagamento'
                      : 'Pagamento'}
                  </Label>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {(
                      selectedSale.payments ?? [
                        { method: selectedSale.paymentMethod, amountCents: selectedSale.totalCents },
                      ]
                    ).map((pay, idx) => (
                      <div
                        key={`${pay.method}-${idx}`}
                        className="flex items-center justify-between gap-2 rounded-xl border-2 border-neutral-200 bg-neutral-50/70 px-3.5 py-2.5"
                      >
                        <div>
                          <div className="text-sm font-bold text-neutral-950">
                            {PAYMENT_LABELS[pay.method]}
                          </div>
                          {pay.method === 'cartao_credito' && pay.installments && (
                            <div className="text-xs text-neutral-500 tabular">
                              {pay.installments === 1
                                ? 'À vista (1x)'
                                : `${pay.installments}x de ${formatCentsToBrl(
                                    Math.round(pay.amountCents / pay.installments),
                                  )}`}
                            </div>
                          )}
                        </div>
                        <span className="text-sm font-extrabold text-neutral-950 tabular">
                          {formatCentsToBrl(pay.amountCents)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Itens da Venda ({selectedSale.items.length})</Label>
                  {selectedSale.items.map((item, idx) => (
                    <div
                      key={`${item.description}-${idx}`}
                      className="flex items-center justify-between gap-3 rounded-xl border-2 border-neutral-200 bg-neutral-50/50 px-3.5 py-2.5"
                    >
                      <div>
                        <div className="text-sm font-bold text-neutral-950">{item.description}</div>
                        <div className="text-xs text-neutral-500 tabular">
                          {item.quantity}x {formatCentsToBrl(item.unitPriceCents)}
                        </div>
                      </div>
                      <div className="text-sm font-extrabold text-neutral-950 tabular">
                        {formatCentsToBrl(item.totalCents)}
                      </div>
                    </div>
                  ))}
                </div>

                {selectedSale.discountCents > 0 && (
                  <div className="flex justify-between rounded-xl border-2 border-neutral-200 bg-neutral-50/80 px-3.5 py-2.5 text-sm tabular">
                    <span className="text-neutral-600">Desconto aplicado</span>
                    <span className="font-bold">-{formatCentsToBrl(selectedSale.discountCents)}</span>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
