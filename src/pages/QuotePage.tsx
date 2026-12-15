import { ArrowRight, Check, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AssemblyPreviewSvg } from '../components/AssemblyPreviewSvg';
import { Alert } from '../components/ui/alert';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label, Select } from '../components/ui/input';
import {
  formatAreaM2,
  formatCentsToBrl,
  formatDateTimePtBr,
  parseBrlInputToCents,
} from '../domain/formatters';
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

const STATUS_BADGE: Record<
  QuoteStatus,
  { label: string; variant: 'neutral' | 'success' | 'info' }
> = {
  rascunho: { label: 'Rascunho', variant: 'neutral' },
  aprovado: { label: 'Aprovado', variant: 'success' },
  convertido: { label: 'Convertido', variant: 'info' },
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
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-neutral-950">
          Orçamento e Simulador de Montagem
        </h2>
        <p className="text-sm text-neutral-600">
          Configure dimensões em milímetros, ferragens e acompanhe o cálculo exato em tempo real.
        </p>
      </div>

      {formError && (
        <Alert variant="danger" role="alert">
          {formError}
        </Alert>
      )}
      {feedback && (
        <Alert variant="success" role="status">
          {feedback}
        </Alert>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-start">
        <Card className="md:col-span-7" aria-label="Montagem de orçamento">
          <CardHeader>
            <CardTitle>Dados do Orçamento e Item</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="quote-customer">Cliente</Label>
                <Input
                  id="quote-customer"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ex: Construtora Horizonte"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quote-discount">Desconto (R$)</Label>
                <Input
                  id="quote-discount"
                  type="text"
                  inputMode="decimal"
                  className="tabular"
                  value={discountInput}
                  onChange={(e) => setDiscountInput(e.target.value)}
                />
              </div>
            </div>

            <hr className="border-neutral-200" />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="item-preset">Tipo de Montagem</Label>
                <Select
                  id="item-preset"
                  value={preset}
                  onChange={(e) => setPreset(e.target.value as AssemblyPreset)}
                >
                  <option value="box">Box de Banheiro</option>
                  <option value="janela">Janela de Correr</option>
                  <option value="porta">Porta Pivotante</option>
                  <option value="espelho">Espelho Lapidado</option>
                  <option value="chapa">Chapa Simples</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-glass">Vidro / Espessura</Label>
                <Select
                  id="item-glass"
                  value={glassId}
                  onChange={(e) => setGlassId(e.target.value)}
                >
                  {catalog.glasses.map((glass) => (
                    <option key={glass.id} value={glass.id}>
                      {glass.name} {glass.thicknessMm}mm ({formatCentsToBrl(glass.pricePerM2Cents)}
                      /m²)
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="item-width">Largura (mm)</Label>
                <Input
                  id="item-width"
                  type="number"
                  min={1}
                  max={10000}
                  className="tabular"
                  value={widthInput}
                  onChange={(e) => setWidthInput(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-height">Altura (mm)</Label>
                <Input
                  id="item-height"
                  type="number"
                  min={1}
                  max={10000}
                  className="tabular"
                  value={heightInput}
                  onChange={(e) => setHeightInput(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="item-qty">Quantidade</Label>
                <Input
                  id="item-qty"
                  type="number"
                  min={1}
                  className="tabular"
                  value={quantityInput}
                  onChange={(e) => setQuantityInput(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-medium text-neutral-900">Ferragens e Acessórios</span>
              <div className="space-y-2">
                {catalog.hardware.map((hw) => {
                  const qty = selectedHardware[hw.id] ?? 0;
                  const isChecked = qty > 0;
                  return (
                    <div
                      key={hw.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-neutral-200 px-3 py-2"
                    >
                      <label className="inline-flex items-center gap-2.5 text-sm font-medium text-neutral-800 cursor-pointer">
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-neutral-950"
                          checked={isChecked}
                          onChange={(e) => handleToggleHardware(hw.id, e.target.checked)}
                        />
                        <span>
                          {hw.name}{' '}
                          <span className="text-neutral-500 tabular">
                            ({formatCentsToBrl(hw.unitPriceCents)}/{hw.unit})
                          </span>
                        </span>
                      </label>
                      {isChecked && (
                        <div className="flex items-center gap-2">
                          <Label htmlFor={`hw-qty-${hw.id}`} className="text-xs text-neutral-500">
                            Qtd
                          </Label>
                          <Input
                            id={`hw-qty-${hw.id}`}
                            type="number"
                            min={1}
                            className="h-8 w-16 px-2 text-center tabular"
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

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-sm text-neutral-600 tabular">
                {draftItemPreview.item
                  ? `Item atual: ${formatCentsToBrl(draftItemPreview.item.lineTotalCents)} (${formatAreaM2(draftItemPreview.item.chargeableAreaM2)})`
                  : draftItemPreview.error}
              </span>
              <Button
                variant="outline"
                onClick={handleAddItem}
                disabled={Boolean(draftItemPreview.error)}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Adicionar Item</span>
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-5 bg-neutral-50/70" aria-label="Resumo e prévia do orçamento">
          <CardHeader>
            <CardTitle>Prévia e Resumo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <AssemblyPreviewSvg
              preset={preset}
              widthMm={Number(widthInput)}
              heightMm={Number(heightInput)}
              glassLabel={
                selectedGlass ? `${selectedGlass.name} ${selectedGlass.thicknessMm}mm` : ''
              }
            />

            <div className="space-y-2">
              <h4 className="text-sm font-semibold text-neutral-900">
                Itens no Orçamento ({quoteItems.length})
              </h4>
              {quoteItems.length === 0 ? (
                <p className="rounded-md border border-dashed border-neutral-300 bg-white p-3 text-xs text-neutral-500">
                  Nenhum item adicionado ainda. Configure ao lado e clique em Adicionar Item.
                </p>
              ) : (
                <div className="space-y-2">
                  {quoteCalculation.result?.calculatedItems.map((calc) => (
                    <div
                      key={calc.id}
                      className="rounded-md border border-neutral-200 bg-white p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <strong className="text-sm text-neutral-950">
                          {calc.quantity}x {calc.glassName} {calc.thicknessMm}mm
                        </strong>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleRemoveItem(calc.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Remover</span>
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between text-xs text-neutral-500 tabular">
                        <span>
                          {calc.widthMm}x{calc.heightMm}mm ({formatAreaM2(calc.chargeableAreaM2)})
                        </span>
                        <span>
                          Vidro {formatCentsToBrl(calc.unitGlassCents)} + Ferr.{' '}
                          {formatCentsToBrl(calc.unitHardwareCents)}
                        </span>
                      </div>
                      <div className="text-right text-sm font-bold text-neutral-950 tabular">
                        {formatCentsToBrl(calc.lineTotalCents)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <hr className="border-neutral-200" />

            {quoteCalculation.error ? (
              <p className="text-sm font-medium text-red-700">{quoteCalculation.error}</p>
            ) : (
              <div className="space-y-1.5 text-sm tabular">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Subtotal</span>
                  <span>{formatCentsToBrl(quoteCalculation.result?.subtotalCents ?? 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Desconto</span>
                  <span>-{formatCentsToBrl(quoteCalculation.result?.discountCents ?? 0)}</span>
                </div>
                <div className="flex items-baseline justify-between pt-1">
                  <strong className="text-base text-neutral-950">Total</strong>
                  <span className="text-2xl font-bold text-neutral-950">
                    {formatCentsToBrl(quoteCalculation.result?.totalCents ?? 0)}
                  </span>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                variant="outline"
                className="flex-1"
                disabled={isSaving || quoteItems.length === 0}
                onClick={() => handleSave(false)}
              >
                {isSaving ? 'Salvando...' : 'Salvar Orçamento'}
              </Button>
              <Button
                className="flex-1"
                disabled={isSaving || quoteItems.length === 0}
                onClick={() => handleSave(true)}
              >
                <span>Enviar para PDV</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <section className="space-y-3" aria-label="Orçamentos salvos">
        <h3 className="text-lg font-semibold text-neutral-950">Orçamentos Salvos</h3>
        {quotes.length === 0 ? (
          <Card className="p-4 text-sm text-neutral-500">Nenhum orçamento salvo no momento.</Card>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-neutral-200 bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-700">
                  <th className="px-4 py-2.5 font-semibold">Código</th>
                  <th className="px-4 py-2.5 font-semibold">Cliente</th>
                  <th className="px-4 py-2.5 font-semibold">Data</th>
                  <th className="px-4 py-2.5 font-semibold">Status</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Total</th>
                  <th className="px-4 py-2.5 text-right font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {quotes.map((quote) => {
                  const statusMeta = STATUS_BADGE[quote.status];
                  return (
                    <tr key={quote.id} className="hover:bg-neutral-50/70">
                      <td className="px-4 py-2.5 font-mono text-xs font-semibold">{quote.code}</td>
                      <td className="px-4 py-2.5 font-medium text-neutral-900">
                        {quote.customerName}
                      </td>
                      <td className="px-4 py-2.5 tabular text-neutral-500">
                        {formatDateTimePtBr(quote.createdAt)}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular">
                        {formatCentsToBrl(quote.totalCents)}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          {quote.status === 'rascunho' && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => onUpdateQuoteStatus(quote.id, 'aprovado')}
                            >
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Aprovar</span>
                            </Button>
                          )}
                          {quote.status !== 'convertido' && (
                            <Button size="sm" onClick={() => onSendQuoteToPos(quote)}>
                              <span>Enviar para PDV</span>
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </Button>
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
