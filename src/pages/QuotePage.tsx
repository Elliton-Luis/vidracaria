import { useMemo, useState } from 'react';
import { AssemblyPreviewSvg } from '../components/AssemblyPreviewSvg';
import { formatAreaM2, formatCentsToBrl, formatDateTimePtBr, parseBrlInputToCents } from '../domain/formatters';
import { calculateQuote } from '../domain/quoteCalculator';
import {
  AssemblyPreset,
  Catalog,
  Quote,
  QuoteHardwareInput,
  QuoteItemInput,
  QuoteStatus,
} from '../domain/types';
import { SaveQuoteInput } from '../services/api';

interface QuotePageProps {
  catalog: Catalog;
  quotes: Quote[];
  onSaveQuote: (input: SaveQuoteInput) => Promise<Quote>;
  onUpdateQuoteStatus: (id: string, status: QuoteStatus) => Promise<Quote>;
  onSendQuoteToPos: (quote: Quote) => void;
}

const STATUS_BADGE: Record<QuoteStatus, { label: string; className: string }> = {
  rascunho: { label: 'Rascunho', className: 'badge badge-neutral' },
  aprovado: { label: 'Aprovado', className: 'badge badge-success' },
  convertido: { label: 'Convertido', className: 'badge badge-info' },
};

export function QuotePage({
  catalog,
  quotes,
  onSaveQuote,
  onUpdateQuoteStatus,
  onSendQuoteToPos,
}: QuotePageProps) {
  const defaultGlassId = catalog.glasses[0]?.id ?? '';

  const [customerName, setCustomerName] = useState('');
  const [discountInput, setDiscountInput] = useState('0,00');
  const [quoteItems, setQuoteItems] = useState<QuoteItemInput[]>([]);

  const [preset, setPreset] = useState<AssemblyPreset>('box');
  const [glassId, setGlassId] = useState(defaultGlassId);
  const [widthInput, setWidthInput] = useState('1200');
  const [heightInput, setHeightInput] = useState('1900');
  const [quantityInput, setQuantityInput] = useState('1');
  const [selectedHardware, setSelectedHardware] = useState<Record<string, number>>({});

  const [formError, setFormError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const selectedGlass = catalog.glasses.find((g) => g.id === glassId) ?? catalog.glasses[0];

  const draftItemPreview = useMemo(() => {
    const widthMm = Number(widthInput);
    const heightMm = Number(heightInput);
    const quantity = Number(quantityInput);
    const hardware: QuoteHardwareInput[] = Object.entries(selectedHardware)
      .filter(([, qty]) => qty > 0)
      .map(([hardwareId, qty]) => ({ hardwareId, quantity: qty }));

    try {
      const calc = calculateQuote(
        {
          items: [
            {
              id: 'draft-preview',
              preset,
              glassId,
              widthMm,
              heightMm,
              quantity,
              hardware,
            },
          ],
          discountCents: 0,
        },
        catalog,
      );
      return { error: null, item: calc.calculatedItems[0] };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : 'Medidas inválidas.',
        item: null,
      };
    }
  }, [catalog, glassId, heightInput, preset, quantityInput, selectedHardware, widthInput]);

  const quoteCalculation = useMemo(() => {
    const discountCents = parseBrlInputToCents(discountInput);
    if (discountCents < 0) {
      return { error: 'Desconto inválido.', result: null };
    }
    try {
      const result = calculateQuote(
        { items: quoteItems, discountCents, allowEmptyItems: true },
        catalog,
      );
      return { error: null, result };
    } catch (err) {
      return {
        error: err instanceof Error ? err.message : 'Erro ao calcular orçamento.',
        result: null,
      };
    }
  }, [catalog, discountInput, quoteItems]);

  function handleToggleHardware(hardwareId: string, checked: boolean) {
    setSelectedHardware((prev) => {
      const next = { ...prev };
      if (checked) {
        next[hardwareId] = next[hardwareId] > 0 ? next[hardwareId] : 1;
      } else {
        delete next[hardwareId];
      }
      return next;
    });
  }

  function handleHardwareQtyChange(hardwareId: string, rawQty: string) {
    const parsed = Number.parseInt(rawQty, 10);
    setSelectedHardware((prev) => ({
      ...prev,
      [hardwareId]: Number.isFinite(parsed) && parsed > 0 ? parsed : 1,
    }));
  }

  function handleAddItem() {
    setFormError(null);
    setFeedback(null);
    if (draftItemPreview.error || !draftItemPreview.item) {
      setFormError(draftItemPreview.error ?? 'Verifique os dados do item.');
      return;
    }

    const hardware: QuoteHardwareInput[] = Object.entries(selectedHardware)
      .filter(([, qty]) => qty > 0)
      .map(([hardwareId, qty]) => ({ hardwareId, quantity: qty }));

    const newItem: QuoteItemInput = {
      id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset,
      glassId,
      widthMm: Number(widthInput),
      heightMm: Number(heightInput),
      quantity: Number(quantityInput),
      hardware,
    };

    setQuoteItems((prev) => [...prev, newItem]);
    setSelectedHardware({});
  }

  function handleRemoveItem(itemId: string) {
    setQuoteItems((prev) => prev.filter((item) => item.id !== itemId));
  }

  async function handleSave(sendToPosAfter: boolean) {
    setFormError(null);
    setFeedback(null);

    if (!customerName.trim()) {
      setFormError('Informe o nome do cliente para salvar o orçamento.');
      return;
    }
    if (quoteItems.length === 0) {
      setFormError('Adicione pelo menos 1 item antes de salvar o orçamento.');
      return;
    }

    const discountCents = parseBrlInputToCents(discountInput);
    if (discountCents < 0) {
      setFormError('Informe um desconto válido.');
      return;
    }

    setIsSaving(true);
    try {
      const saved = await onSaveQuote({
        customerName: customerName.trim(),
        items: quoteItems,
        discountCents,
        status: sendToPosAfter ? 'aprovado' : 'rascunho',
      });
      setCustomerName('');
      setDiscountInput('0,00');
      setQuoteItems([]);

      if (sendToPosAfter) {
        onSendQuoteToPos(saved);
      } else {
        setFeedback(`Orçamento ${saved.code} salvo com sucesso.`);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Erro ao salvar orçamento.');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="stack-md">
      <h2 className="page-title">Orçamento e Simulador de Montagem</h2>

      {formError && (
        <div className="alert alert-danger" role="alert">
          {formError}
        </div>
      )}
      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
        </div>
      )}

      <div className="two-col-grid">
        <section className="card stack-md" aria-label="Montagem de orçamento">
          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="quote-customer">Cliente</label>
              <input
                id="quote-customer"
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Ex: Construtora Horizonte"
              />
            </div>
            <div className="field">
              <label htmlFor="quote-discount">Desconto (R$)</label>
              <input
                id="quote-discount"
                type="text"
                inputMode="decimal"
                className="tabular"
                value={discountInput}
                onChange={(e) => setDiscountInput(e.target.value)}
              />
            </div>
          </div>

          <hr className="divider" />

          <h3 className="section-title" style={{ marginBottom: 0 }}>
            Configurar Item
          </h3>

          <div className="form-grid form-grid-2">
            <div className="field">
              <label htmlFor="item-preset">Tipo de Montagem</label>
              <select
                id="item-preset"
                value={preset}
                onChange={(e) => setPreset(e.target.value as AssemblyPreset)}
              >
                <option value="box">Box de Banheiro</option>
                <option value="janela">Janela de Correr</option>
                <option value="porta">Porta Pivotante</option>
                <option value="espelho">Espelho Lapidado</option>
                <option value="chapa">Chapa Simples</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="item-glass">Vidro / Espessura</label>
              <select
                id="item-glass"
                value={glassId}
                onChange={(e) => setGlassId(e.target.value)}
              >
                {catalog.glasses.map((glass) => (
                  <option key={glass.id} value={glass.id}>
                    {glass.name} {glass.thicknessMm}mm ({formatCentsToBrl(glass.pricePerM2Cents)}/m²)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-grid form-grid-3">
            <div className="field">
              <label htmlFor="item-width">Largura (mm)</label>
              <input
                id="item-width"
                type="number"
                min={1}
                max={10000}
                className="tabular"
                value={widthInput}
                onChange={(e) => setWidthInput(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="item-height">Altura (mm)</label>
              <input
                id="item-height"
                type="number"
                min={1}
                max={10000}
                className="tabular"
                value={heightInput}
                onChange={(e) => setHeightInput(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="item-qty">Quantidade</label>
              <input
                id="item-qty"
                type="number"
                min={1}
                className="tabular"
                value={quantityInput}
                onChange={(e) => setQuantityInput(e.target.value)}
              />
            </div>
          </div>

          <div className="stack-sm">
            <span style={{ fontSize: '0.875rem', fontWeight: 600 }}>Ferragens e Acessórios</span>
            <div className="hardware-list">
              {catalog.hardware.map((hw) => {
                const qty = selectedHardware[hw.id] ?? 0;
                const isChecked = qty > 0;
                return (
                  <div key={hw.id} className="hardware-row">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => handleToggleHardware(hw.id, e.target.checked)}
                      />
                      <span>
                        {hw.name} ({formatCentsToBrl(hw.unitPriceCents)}/{hw.unit})
                      </span>
                    </label>
                    {isChecked && (
                      <div className="row-gap">
                        <label htmlFor={`hw-qty-${hw.id}`} className="text-muted" style={{ fontSize: '0.75rem' }}>
                          Qtd
                        </label>
                        <input
                          id={`hw-qty-${hw.id}`}
                          type="number"
                          min={1}
                          className="tabular"
                          style={{ width: '64px', padding: '4px 6px' }}
                          value={qty}
                          onChange={(e) => handleHardwareQtyChange(hw.id, e.target.value)}
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="row-between">
            <span className="text-muted tabular" style={{ fontSize: '0.875rem' }}>
              {draftItemPreview.item
                ? `Item atual: ${formatCentsToBrl(draftItemPreview.item.lineTotalCents)} (${formatAreaM2(draftItemPreview.item.chargeableAreaM2)})`
                : draftItemPreview.error}
            </span>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleAddItem}
              disabled={Boolean(draftItemPreview.error)}
            >
              Adicionar Item
            </button>
          </div>
        </section>

        <aside className="card card-surface stack-md" aria-label="Resumo e prévia do orçamento">
          <AssemblyPreviewSvg
            preset={preset}
            widthMm={Number(widthInput)}
            heightMm={Number(heightInput)}
            glassLabel={
              selectedGlass ? `${selectedGlass.name} ${selectedGlass.thicknessMm}mm` : ''
            }
          />

          <div className="stack-sm">
            <h3 className="section-title" style={{ marginBottom: 0 }}>
              Itens no Orçamento ({quoteItems.length})
            </h3>
            {quoteItems.length === 0 ? (
              <p className="text-muted" style={{ margin: 0, fontSize: '0.875rem' }}>
                Nenhum item adicionado ainda. Configure ao lado e clique em Adicionar Item.
              </p>
            ) : (
              <div className="stack-sm">
                {quoteCalculation.result?.calculatedItems.map((calc) => (
                  <div
                    key={calc.id}
                    className="card"
                    style={{ padding: '10px 12px', backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <div className="row-between">
                      <strong style={{ fontSize: '0.875rem' }}>
                        {calc.quantity}x {calc.glassName} {calc.thicknessMm}mm
                      </strong>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleRemoveItem(calc.id)}
                      >
                        Remover
                      </button>
                    </div>
                    <div className="row-between text-muted tabular" style={{ fontSize: '0.75rem', marginTop: '4px' }}>
                      <span>
                        {calc.widthMm}x{calc.heightMm}mm ({formatAreaM2(calc.chargeableAreaM2)})
                      </span>
                      <span>
                        Vidro {formatCentsToBrl(calc.unitGlassCents)} + Ferr.{' '}
                        {formatCentsToBrl(calc.unitHardwareCents)}
                      </span>
                    </div>
                    <div className="text-right tabular" style={{ fontWeight: 700, marginTop: '4px' }}>
                      {formatCentsToBrl(calc.lineTotalCents)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <hr className="divider" />

          {quoteCalculation.error ? (
            <p className="error-text">{quoteCalculation.error}</p>
          ) : (
            <div className="stack-sm tabular">
              <div className="row-between">
                <span className="text-muted">Subtotal</span>
                <span>{formatCentsToBrl(quoteCalculation.result?.subtotalCents ?? 0)}</span>
              </div>
              <div className="row-between">
                <span className="text-muted">Desconto</span>
                <span>-{formatCentsToBrl(quoteCalculation.result?.discountCents ?? 0)}</span>
              </div>
              <div className="row-between">
                <strong>Total</strong>
                <span className="total-highlight">
                  {formatCentsToBrl(quoteCalculation.result?.totalCents ?? 0)}
                </span>
              </div>
            </div>
          )}

          <div className="row-gap">
            <button
              type="button"
              className="btn btn-secondary"
              style={{ flex: 1 }}
              disabled={isSaving || quoteItems.length === 0}
              onClick={() => handleSave(false)}
            >
              {isSaving ? 'Salvando...' : 'Salvar Orçamento'}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={isSaving || quoteItems.length === 0}
              onClick={() => handleSave(true)}
            >
              Enviar para PDV
            </button>
          </div>
        </aside>
      </div>

      <section className="stack-sm" aria-label="Orçamentos salvos">
        <h3 className="section-title">Orçamentos Salvos</h3>
        {quotes.length === 0 ? (
          <div className="card text-muted">Nenhum orçamento salvo no momento.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Cliente</th>
                  <th>Data</th>
                  <th>Status</th>
                  <th className="text-right">Total</th>
                  <th className="text-right">Ações</th>
                </tr>
              </thead>
              <tbody>
                {quotes.map((quote) => {
                  const statusMeta = STATUS_BADGE[quote.status];
                  return (
                    <tr key={quote.id}>
                      <td className="mono">{quote.code}</td>
                      <td>{quote.customerName}</td>
                      <td className="tabular text-muted">{formatDateTimePtBr(quote.createdAt)}</td>
                      <td>
                        <span className={statusMeta.className}>{statusMeta.label}</span>
                      </td>
                      <td className="text-right tabular" style={{ fontWeight: 600 }}>
                        {formatCentsToBrl(quote.totalCents)}
                      </td>
                      <td className="text-right">
                        <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
                          {quote.status === 'rascunho' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => onUpdateQuoteStatus(quote.id, 'aprovado')}
                            >
                              Aprovar
                            </button>
                          )}
                          {quote.status !== 'convertido' && (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              onClick={() => onSendQuoteToPos(quote)}
                            >
                              Enviar para PDV
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
