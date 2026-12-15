import { AlertTriangle, Check, Plus, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Alert } from '../components/ui/alert';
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
    if (!initialDraft) {
      return;
    }
    setQuoteId(initialDraft.quoteId);
    setCustomerName(initialDraft.customerName);
    setItems(initialDraft.items);
    setDiscountInput((initialDraft.discountCents / 100).toFixed(2).replace('.', ','));
    setError(null);
    setSuccessMsg(null);
    setLowStockAlerts([]);
    onClearDraft();
  }, [initialDraft, onClearDraft]);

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
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">PDV — Ponto de Venda</h2>
        <p className="text-sm text-neutral-600">
          Converta orçamentos ou registre vendas diretas com baixa de estoque e entrada no caixa.
        </p>
      </div>

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}
      {successMsg && (
        <Alert variant="success" role="status">
          {successMsg}
        </Alert>
      )}
      {lowStockAlerts.length > 0 && (
        <Alert variant="warning" role="status">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Alerta de estoque baixo após venda:</strong>{' '}
            {lowStockAlerts
              .map((item) => `${item.name} (${item.quantity} ${item.unit})`)
              .join(', ')}
          </div>
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-start">
        <Card className="md:col-span-7" aria-label="Itens da venda">
          <CardHeader>
            <CardTitle>Itens da Venda</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="space-y-1.5">
              <Label htmlFor="pos-load-quote">Carregar Orçamento Aberto</Label>
              <Select
                id="pos-load-quote"
                value={quoteId ?? ''}
                onChange={(e) => handleLoadQuote(e.target.value)}
              >
                <option value="">-- Selecionar orçamento --</option>
                {availableQuotes.map((q) => (
                  <option key={q.id} value={q.id}>
                    {q.code} — {q.customerName} ({formatCentsToBrl(q.totalCents)})
                  </option>
                ))}
              </Select>
            </div>

            <hr className="border-t-2 border-neutral-100" />

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-neutral-900">Adicionar Item Avulso</h4>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label htmlFor="pos-item-desc">Descrição</Label>
                  <Input
                    id="pos-item-desc"
                    type="text"
                    value={directDescription}
                    onChange={(e) => setDirectDescription(e.target.value)}
                    placeholder="Ex: Silicone Neutro"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pos-item-qty">Quantidade</Label>
                  <Input
                    id="pos-item-qty"
                    type="number"
                    min={1}
                    className="tabular"
                    value={directQty}
                    onChange={(e) => setDirectQty(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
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
                <span className="text-xs text-neutral-500">
                  {quoteId ? 'Venda vinculada a orçamento' : 'Venda direta de balcão'}
                </span>
                <Button variant="outline" onClick={handleAddDirectItem}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Adicionar ao PDV</span>
                </Button>
              </div>
            </div>

            <hr className="border-t-2 border-neutral-100" />

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-neutral-900">
                Carrinho ({items.length})
              </h4>
              {items.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50/70 p-4 text-center text-xs text-neutral-500">
                  Nenhum item no caixa. Carregue um orçamento ou adicione um item acima.
                </p>
              ) : (
                <div className="space-y-2">
                  {items.map((item, idx) => (
                    <div
                      key={`${item.description}-${idx}`}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-neutral-200 bg-white px-3.5 py-2.5"
                    >
                      <div>
                        <div className="text-sm font-semibold text-neutral-950">
                          {item.description}
                        </div>
                        <div className="text-xs text-neutral-500 tabular">
                          {item.quantity}x {formatCentsToBrl(item.unitPriceCents)}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold tabular">
                          {formatCentsToBrl(item.totalCents)}
                        </span>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveItem(idx)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remover</span>
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-5 border-neutral-300/90 bg-white" aria-label="Fechamento da venda">
          <CardHeader>
            <CardTitle>Fechamento</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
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

            <div className="space-y-1.5">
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

            <label className="inline-flex items-center gap-2.5 text-sm font-medium text-neutral-800 cursor-pointer">
              <input
                type="checkbox"
                className="h-4 w-4 accent-neutral-950"
                checked={autoDeductStock}
                onChange={(e) => setAutoDeductStock(e.target.checked)}
              />
              <span>Dar baixa automática no estoque</span>
            </label>

            <hr className="border-t-2 border-neutral-100" />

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
                <strong className="text-base text-neutral-950">Total a Receber</strong>
                <span className="text-2xl font-extrabold tracking-tight text-neutral-950">
                  {formatCentsToBrl(totalCents)}
                </span>
              </div>
            </div>

            <Button
              className="w-full"
              disabled={isSubmitting || items.length === 0}
              onClick={handleFinalizeSale}
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              <span>{isSubmitting ? 'Registrando...' : 'Finalizar Venda'}</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-3" aria-label="Histórico de vendas">
        <h3 className="text-lg font-semibold text-neutral-950">Vendas Recentes</h3>
        {sales.length === 0 ? (
          <Card className="p-4 text-sm text-neutral-500">Nenhuma venda registrada ainda.</Card>
        ) : (
          <div className="overflow-x-auto rounded-2xl border-2 border-neutral-200/90 bg-white shadow-[0_2px_8px_rgba(10,10,10,0.03)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-neutral-200 bg-neutral-50/90 text-xs uppercase tracking-wider text-neutral-600">
                  <th className="px-4 py-3 font-bold">Código</th>
                  <th className="px-4 py-3 font-bold">Cliente</th>
                  <th className="px-4 py-3 font-bold">Pagamento</th>
                  <th className="px-4 py-3 font-bold">Data</th>
                  <th className="px-4 py-3 text-right font-bold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {sales.map((sale) => (
                  <tr key={sale.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{sale.code}</td>
                    <td className="px-4 py-2.5 font-medium text-neutral-900">
                      {sale.customerName}
                    </td>
                    <td className="px-4 py-2.5 text-neutral-700">
                      {PAYMENT_LABELS[sale.paymentMethod]}
                    </td>
                    <td className="px-4 py-2.5 tabular text-neutral-500">
                      {formatDateTimePtBr(sale.createdAt)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-semibold tabular">
                      {formatCentsToBrl(sale.totalCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
