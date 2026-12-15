import { useEffect, useMemo, useState } from 'react';
import { formatCentsToBrl, formatDateTimePtBr, parseBrlInputToCents } from '../domain/formatters';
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
  const totalCents = discountCents >= 0 ? Math.max(0, subtotalCents - discountCents) : subtotalCents;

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
    <div className="stack-md">
      <h2 className="page-title">PDV — Ponto de Venda</h2>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="alert alert-success" role="status">
          {successMsg}
        </div>
      )}
      {lowStockAlerts.length > 0 && (
        <div className="alert alert-warning" role="status">
          <strong>Alerta de estoque baixo após venda:</strong>{' '}
          {lowStockAlerts.map((item) => `${item.name} (${item.quantity} ${item.unit})`).join(', ')}
        </div>
      )}

      <div className="two-col-grid">
        <section className="card stack-md" aria-label="Itens da venda">
          <div className="field">
            <label htmlFor="pos-load-quote">Carregar Orçamento Aberto</label>
            <select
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
            </select>
          </div>

          <hr className="divider" />

          <h3 className="section-title" style={{ marginBottom: 0 }}>
            Adicionar Item Avulso
          </h3>
          <div className="form-grid form-grid-3">
            <div className="field">
              <label htmlFor="pos-item-desc">Descrição</label>
              <input
                id="pos-item-desc"
                type="text"
                value={directDescription}
                onChange={(e) => setDirectDescription(e.target.value)}
                placeholder="Ex: Silicone Neutro"
              />
            </div>
            <div className="field">
              <label htmlFor="pos-item-qty">Quantidade</label>
              <input
                id="pos-item-qty"
                type="number"
                min={1}
                className="tabular"
                value={directQty}
                onChange={(e) => setDirectQty(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="pos-item-price">Unitário (R$)</label>
              <input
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

          <div className="row-between">
            <span className="text-muted" style={{ fontSize: '0.875rem' }}>
              {quoteId ? 'Venda vinculada a orçamento' : 'Venda direta de balcão'}
            </span>
            <button type="button" className="btn btn-secondary" onClick={handleAddDirectItem}>
              Adicionar ao PDV
            </button>
          </div>

          <hr className="divider" />

          <div className="stack-sm">
            <h3 className="section-title" style={{ marginBottom: 0 }}>
              Itens da Venda ({items.length})
            </h3>
            {items.length === 0 ? (
              <p className="text-muted" style={{ margin: 0, fontSize: '0.875rem' }}>
                Nenhum item no caixa. Carregue um orçamento ou adicione um item acima.
              </p>
            ) : (
              items.map((item, idx) => (
                <div key={`${item.description}-${idx}`} className="hardware-row">
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{item.description}</div>
                    <div className="text-muted tabular" style={{ fontSize: '0.75rem' }}>
                      {item.quantity}x {formatCentsToBrl(item.unitPriceCents)}
                    </div>
                  </div>
                  <div className="row-gap">
                    <span className="tabular" style={{ fontWeight: 700 }}>
                      {formatCentsToBrl(item.totalCents)}
                    </span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRemoveItem(idx)}
                    >
                      Remover
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <aside className="card card-surface stack-md" aria-label="Fechamento da venda">
          <div className="field">
            <label htmlFor="pos-customer">Cliente</label>
            <input
              id="pos-customer"
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Nome do cliente ou Balcão"
            />
          </div>

          <div className="field">
            <label htmlFor="pos-payment">Forma de Pagamento</label>
            <select
              id="pos-payment"
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            >
              <option value="pix">PIX</option>
              <option value="dinheiro">Dinheiro</option>
              <option value="cartao_debito">Cartão de Débito</option>
              <option value="cartao_credito">Cartão de Crédito</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="pos-discount">Desconto (R$)</label>
            <input
              id="pos-discount"
              type="text"
              inputMode="decimal"
              className="tabular"
              value={discountInput}
              onChange={(e) => setDiscountInput(e.target.value)}
            />
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={autoDeductStock}
              onChange={(e) => setAutoDeductStock(e.target.checked)}
            />
            <span>Dar baixa automática no estoque</span>
          </label>

          <hr className="divider" />

          <div className="stack-sm tabular">
            <div className="row-between">
              <span className="text-muted">Subtotal</span>
              <span>{formatCentsToBrl(subtotalCents)}</span>
            </div>
            <div className="row-between">
              <span className="text-muted">Desconto</span>
              <span>-{formatCentsToBrl(discountCents >= 0 ? discountCents : 0)}</span>
            </div>
            <div className="row-between">
              <strong>Total a Receber</strong>
              <span className="total-highlight">{formatCentsToBrl(totalCents)}</span>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-primary"
            disabled={isSubmitting || items.length === 0}
            onClick={handleFinalizeSale}
          >
            {isSubmitting ? 'Registrando...' : 'Finalizar Venda'}
          </button>
        </aside>
      </div>

      <section className="stack-sm" aria-label="Histórico de vendas">
        <h3 className="section-title">Vendas Recentes</h3>
        {sales.length === 0 ? (
          <div className="card text-muted">Nenhuma venda registrada ainda.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Pagamento</th>
                  <th>Data</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((sale) => (
                  <tr key={sale.id}>
                    <td className="mono">{sale.code}</td>
                    <td>{sale.customerName}</td>
                    <td>{PAYMENT_LABELS[sale.paymentMethod]}</td>
                    <td className="tabular text-muted">{formatDateTimePtBr(sale.createdAt)}</td>
                    <td className="text-right tabular" style={{ fontWeight: 600 }}>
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
