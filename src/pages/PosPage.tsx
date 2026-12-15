import {
  AlertTriangle,
  Check,
  Plus,
  Receipt,
  ShoppingCart,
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
import { Catalog, PaymentMethod, Quote, Sale, SaleItem, StockItem } from '../domain/types';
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

export function PosPage({
  catalog,
  quotes,
  sales,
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('pix');
  const [autoDeductStock, setAutoDeductStock] = useState(true);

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
    setDiscountInput((initialDraft.discountCents / 100).toFixed(2).replace('.', ','));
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
    setDiscountInput((found.discountCents / 100).toFixed(2).replace('.', ','));
  }

  function handleAddDirectItem() {
    setError(null);
    const desc = directDescription.trim();
    const qty = Number.parseInt(directQty, 10);
    const unitPriceCents = parseBrlInputToCents(directPriceInput);

    if (!desc) {
      setError('Informe a descrição do item avulso.');
      return;
    }
    if (!Number.isInteger(qty) || qty <= 0) {
      setError('Quantidade deve ser um inteiro maior que zero.');
      return;
    }
    if (unitPriceCents <= 0) {
      setError('Informe um valor unitário maior que zero.');
      return;
    }

    setItems((prev) => [
      ...prev,
      {
        description: desc,
        quantity: qty,
        unitPriceCents,
        totalCents: unitPriceCents * qty,
      },
    ]);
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

    setIsSubmitting(true);
    try {
      const result = await onCreateSale({
        quoteId,
        customerName: customerName.trim(),
        items,
        discountCents,
        paymentMethod,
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
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-start">
          <Card className="md:col-span-7" aria-label="Itens da venda">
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
                <Label htmlFor="pos-load-quote">Carregar Orçamento</Label>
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
                        type="number"
                        min={1}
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
                  <div className="flex justify-end">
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

          <Card className="md:col-span-5 border-neutral-300/90 bg-white" aria-label="Fechamento da venda">
            <CardHeader className="border-b-2 border-neutral-100 pb-4">
              <CardTitle>Fechamento</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <div className="space-y-1.5">
                <Label htmlFor="pos-customer">Cliente</Label>
                <Input
                  id="pos-customer"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nome do cliente ou Balcão"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="pos-payment">Pagamento</Label>
                  <Select
                    id="pos-payment"
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  >
                    <option value="pix">PIX</option>
                    <option value="dinheiro">Dinheiro</option>
                    <option value="cartao_debito">Débito</option>
                    <option value="cartao_credito">Crédito</option>
                  </Select>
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
                      <Badge variant="neutral">{PAYMENT_LABELS[sale.paymentMethod]}</Badge>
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
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-neutral-500">
                      {selectedSale.code}
                    </span>
                    <Badge variant="success">{PAYMENT_LABELS[selectedSale.paymentMethod]}</Badge>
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
