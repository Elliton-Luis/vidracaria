import {
  ArrowRight,
  Check,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AssemblyPreviewSvg } from '../components/AssemblyPreviewSvg';
import {
  AssemblySprite,
  getGlassVisual,
  HardwareSprite,
  PRESET_META,
  PRESET_ORDER,
} from '../components/ItemSprites';
import { Alert } from '../components/ui/alert';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label } from '../components/ui/input';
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
import { cn } from '../lib/cn';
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
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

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
  const presetMeta = PRESET_META[preset];

  const activeHardwareIds = useMemo(
    () =>
      Object.entries(selectedHardware)
        .filter(([, qty]) => qty > 0)
        .map(([id]) => id),
    [selectedHardware],
  );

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

  function handleSelectPreset(nextPreset: AssemblyPreset) {
    setPreset(nextPreset);
    if (!editingItemId) {
      const meta = PRESET_META[nextPreset];
      setWidthInput(String(meta.defaultWidthMm));
      setHeightInput(String(meta.defaultHeightMm));
      if (catalog.glasses.some((g) => g.id === meta.recommendedGlassId)) {
        setGlassId(meta.recommendedGlassId);
      }
    }
  }

  function handleApplyRecommendedKit() {
    const nextHardware: Record<string, number> = {};
    for (const rec of presetMeta.recommendedHardware) {
      if (catalog.hardware.some((hw) => hw.id === rec.hardwareId)) {
        nextHardware[rec.hardwareId] = rec.quantity;
      }
    }
    setSelectedHardware(nextHardware);
    if (catalog.glasses.some((g) => g.id === presetMeta.recommendedGlassId)) {
      setGlassId(presetMeta.recommendedGlassId);
    }
  }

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

  function handleHardwareQtyDelta(hardwareId: string, delta: number) {
    setSelectedHardware((prev) => {
      const current = prev[hardwareId] ?? 0;
      const nextVal = current + delta;
      const next = { ...prev };
      if (nextVal <= 0) {
        delete next[hardwareId];
      } else {
        next[hardwareId] = nextVal;
      }
      return next;
    });
  }

  function handleItemQuantityDelta(delta: number) {
    const current = Number.parseInt(quantityInput, 10);
    const base = Number.isFinite(current) && current > 0 ? current : 1;
    setQuantityInput(String(Math.max(1, base + delta)));
  }

  function handleAddOrUpdateItem() {
    setFormError(null);
    setFeedback(null);
    if (draftItemPreview.error || !draftItemPreview.item) {
      setFormError(draftItemPreview.error ?? 'Verifique os dados do item.');
      return;
    }

    const hardware: QuoteHardwareInput[] = Object.entries(selectedHardware)
      .filter(([, qty]) => qty > 0)
      .map(([hardwareId, qty]) => ({ hardwareId, quantity: qty }));

    if (editingItemId) {
      setQuoteItems((prev) =>
        prev.map((item) =>
          item.id === editingItemId
            ? {
                ...item,
                preset,
                glassId,
                widthMm: Number(widthInput),
                heightMm: Number(heightInput),
                quantity: Number(quantityInput),
                hardware,
              }
            : item,
        ),
      );
      setEditingItemId(null);
      setSelectedHardware({});
      setQuantityInput('1');
      return;
    }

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
    setQuantityInput('1');
  }

  function handleStartEditItem(itemId: string) {
    const target = quoteItems.find((item) => item.id === itemId);
    if (!target) {
      return;
    }
    setEditingItemId(target.id);
    setPreset(target.preset);
    setGlassId(target.glassId);
    setWidthInput(String(target.widthMm));
    setHeightInput(String(target.heightMm));
    setQuantityInput(String(target.quantity));
    const hwMap: Record<string, number> = {};
    for (const hw of target.hardware) {
      hwMap[hw.hardwareId] = hw.quantity;
    }
    setSelectedHardware(hwMap);
    setFormError(null);
    setFeedback(null);
  }

  function handleCancelEdit() {
    setEditingItemId(null);
    setSelectedHardware({});
    setQuantityInput('1');
  }

  function handleRemoveItem(itemId: string) {
    setQuoteItems((prev) => prev.filter((item) => item.id !== itemId));
    if (editingItemId === itemId) {
      setEditingItemId(null);
    }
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
      setEditingItemId(null);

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

  const isMinAreaApplied =
    draftItemPreview.item !== null &&
    draftItemPreview.item.chargeableAreaM2 > draftItemPreview.item.realAreaM2;

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">
            Simulador de Orçamento
          </h2>
          <p className="mt-0.5 text-sm text-neutral-600">
            Escolha o modelo, ajuste medidas e ferragens e visualize a prévia técnica em tempo real.
          </p>
        </div>
        {quoteItems.length > 0 && (
          <Badge variant="info" className="px-3 py-1 text-xs">
            {quoteItems.length} {quoteItems.length === 1 ? 'item no orçamento' : 'itens no orçamento'}
          </Badge>
        )}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* LEFT COLUMN: INTERACTIVE SIMULATOR */}
        <Card className="lg:col-span-7" aria-label="Simulador de montagem de item">
          <CardHeader className="flex-row items-center justify-between border-b-2 border-neutral-100 pb-4">
            <div>
              <CardTitle>
                {editingItemId ? 'Editando Item do Orçamento' : 'Configurar Item'}
              </CardTitle>
              <p className="text-xs text-neutral-500">
                Selecione o tipo de montagem, o vidro e as ferragens compatíveis.
              </p>
            </div>
            {editingItemId && (
              <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Cancelar</span>
              </Button>
            )}
          </CardHeader>

          <CardContent className="space-y-6 pt-5">
            {/* 1. VISUAL PRESET PICKER WITH SPRITES */}
            <div className="space-y-2.5">
              <Label>1. Tipo de Montagem</Label>
              <div
                className="grid grid-cols-2 gap-2.5 sm:grid-cols-5"
                role="radiogroup"
                aria-label="Tipo de Montagem"
              >
                {PRESET_ORDER.map((presetKey) => {
                  const meta = PRESET_META[presetKey];
                  const isSelected = preset === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => handleSelectPreset(presetKey)}
                      className={cn(
                        'group relative flex flex-col items-center gap-1.5 rounded-xl border-2 p-3 text-center transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950',
                        isSelected
                          ? 'border-neutral-950 bg-neutral-950/[0.03] shadow-xs'
                          : 'border-neutral-200 bg-white hover:border-neutral-400 hover:bg-neutral-50/60',
                      )}
                    >
                      {isSelected && (
                        <span
                          className="absolute top-2 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-neutral-950 text-white"
                          aria-hidden="true"
                        >
                          <Check className="h-2.5 w-2.5" strokeWidth={3} />
                        </span>
                      )}
                      <AssemblySprite
                        preset={presetKey}
                        glassIdOrName={isSelected ? selectedGlass?.id : undefined}
                        size={46}
                        className="transition-transform duration-150 group-hover:scale-105"
                      />
                      <span
                        className={cn(
                          'text-xs font-bold leading-tight',
                          isSelected ? 'text-neutral-950' : 'text-neutral-700',
                        )}
                      >
                        {meta.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. GLASS PICKER WITH VISUAL SWATCHES */}
            <div className="space-y-2.5">
              <Label>2. Vidro e Espessura</Label>
              <div
                className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                role="radiogroup"
                aria-label="Vidro e Espessura"
              >
                {catalog.glasses.map((glass) => {
                  const isSelected = glassId === glass.id;
                  const visual = getGlassVisual(glass.id);
                  return (
                    <button
                      key={glass.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setGlassId(glass.id)}
                      className={cn(
                        'flex items-center justify-between gap-3 rounded-xl border-2 px-3 py-2.5 text-left transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950',
                        isSelected
                          ? 'border-neutral-950 bg-neutral-950/[0.03] shadow-xs'
                          : 'border-neutral-200 bg-white hover:border-neutral-400',
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="h-8 w-8 shrink-0 rounded-lg border-2 border-neutral-300 shadow-inner"
                          style={{ background: visual.swatchBg }}
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-neutral-950">
                            {glass.name}
                          </div>
                          <div className="text-xs font-medium text-neutral-500 tabular">
                            {glass.thicknessMm}mm · {formatCentsToBrl(glass.pricePerM2Cents)}/m²
                          </div>
                        </div>
                      </div>
                      <span
                        className={cn(
                          'flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                          isSelected
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-300 bg-white',
                        )}
                        aria-hidden="true"
                      >
                        {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. DIMENSIONS + QUICK SIZES + QUANTITY */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>3. Medidas e Quantidade</Label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-neutral-500">Padrões:</span>
                  {presetMeta.quickSizes.map((size) => {
                    const isCurrentSize =
                      Number(widthInput) === size.widthMm && Number(heightInput) === size.heightMm;
                    return (
                      <button
                        key={size.label}
                        type="button"
                        onClick={() => {
                          setWidthInput(String(size.widthMm));
                          setHeightInput(String(size.heightMm));
                        }}
                        className={cn(
                          'rounded-lg border-[1.5px] px-2 py-0.5 text-[11px] font-semibold tabular transition-colors cursor-pointer',
                          isCurrentSize
                            ? 'border-neutral-950 bg-neutral-950 text-white'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400 hover:bg-white',
                        )}
                      >
                        {size.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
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
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-11 md:h-10 w-10 shrink-0 rounded-xl"
                      aria-label="Diminuir quantidade"
                      onClick={() => handleItemQuantityDelta(-1)}
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Input
                      id="item-qty"
                      type="number"
                      min={1}
                      className="text-center tabular px-2"
                      value={quantityInput}
                      onChange={(e) => setQuantityInput(e.target.value)}
                    />
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-11 md:h-10 w-10 shrink-0 rounded-xl"
                      aria-label="Aumentar quantidade"
                      onClick={() => handleItemQuantityDelta(1)}
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. HARDWARE WITH SPRITES & RECOMMENDED KIT */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Label>4. Ferragens e Acessórios</Label>
                {presetMeta.recommendedHardware.length > 0 && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleApplyRecommendedKit}
                    className="h-7 rounded-lg px-2.5 text-xs"
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Aplicar kit recomendado</span>
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {catalog.hardware.map((hw) => {
                  const qty = selectedHardware[hw.id] ?? 0;
                  const isChecked = qty > 0;
                  return (
                    <div
                      key={hw.id}
                      className={cn(
                        'flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 transition-all duration-150',
                        isChecked
                          ? 'border-neutral-950 bg-neutral-950/[0.03]'
                          : 'border-neutral-200 bg-white hover:border-neutral-300',
                      )}
                    >
                      <label className="flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          className="h-4 w-4 shrink-0 rounded accent-neutral-950"
                          checked={isChecked}
                          onChange={(e) => handleToggleHardware(hw.id, e.target.checked)}
                        />
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50">
                          <HardwareSprite hardwareId={hw.id} size={28} />
                        </div>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold text-neutral-900">
                            {hw.name}
                          </div>
                          <div className="text-[11px] font-medium text-neutral-500 tabular">
                            {formatCentsToBrl(hw.unitPriceCents)}/{hw.unit}
                          </div>
                        </div>
                      </label>

                      {isChecked && (
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Remover 1 ${hw.name}`}
                            onClick={() => handleHardwareQtyDelta(hw.id, -1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-neutral-200 bg-white text-neutral-800 hover:border-neutral-900 cursor-pointer"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="w-6 text-center text-xs font-bold tabular text-neutral-950">
                            {qty}
                          </span>
                          <button
                            type="button"
                            aria-label={`Adicionar 1 ${hw.name}`}
                            onClick={() => handleHardwareQtyDelta(hw.id, 1)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border-2 border-neutral-200 bg-white text-neutral-800 hover:border-neutral-900 cursor-pointer"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* LIVE ITEM CALCULATION BAR + ADD BUTTON */}
            <div className="rounded-2xl border-2 border-neutral-200 bg-neutral-50/90 p-4 space-y-3">
              {draftItemPreview.item ? (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs tabular">
                  <div>
                    <span className="block font-medium text-neutral-500">Área cobrável</span>
                    <strong className="text-sm text-neutral-950">
                      {formatAreaM2(draftItemPreview.item.chargeableAreaM2)}
                    </strong>
                    {isMinAreaApplied && (
                      <span className="block text-[10px] font-semibold text-amber-700">
                        mín. aplicado
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="block font-medium text-neutral-500">Vidro (un.)</span>
                    <strong className="text-sm text-neutral-950">
                      {formatCentsToBrl(draftItemPreview.item.unitGlassCents)}
                    </strong>
                  </div>
                  <div>
                    <span className="block font-medium text-neutral-500">Ferragens (un.)</span>
                    <strong className="text-sm text-neutral-950">
                      {formatCentsToBrl(draftItemPreview.item.unitHardwareCents)}
                    </strong>
                  </div>
                  <div className="sm:text-right">
                    <span className="block font-medium text-neutral-500">
                      Total do Item ({draftItemPreview.item.quantity}x)
                    </span>
                    <strong className="text-base font-extrabold text-neutral-950">
                      {formatCentsToBrl(draftItemPreview.item.lineTotalCents)}
                    </strong>
                  </div>
                </div>
              ) : (
                <p className="text-sm font-medium text-red-700">{draftItemPreview.error}</p>
              )}

              <Button
                className="w-full h-11"
                onClick={handleAddOrUpdateItem}
                disabled={Boolean(draftItemPreview.error)}
              >
                {editingItemId ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Atualizar Item no Orçamento</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>Adicionar Item ao Orçamento</span>
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* RIGHT COLUMN: LIVE TECHNICAL PREVIEW + QUOTE SUMMARY */}
        <Card
          className="lg:col-span-5 lg:sticky lg:top-24 border-neutral-300/90 bg-white"
          aria-label="Resumo e prévia do orçamento"
        >
          <CardHeader className="border-b-2 border-neutral-100 pb-4">
            <CardTitle>Prévia Técnica &amp; Resumo</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <AssemblyPreviewSvg
              preset={preset}
              widthMm={Number(widthInput)}
              heightMm={Number(heightInput)}
              glassId={selectedGlass?.id}
              thicknessMm={selectedGlass?.thicknessMm}
              selectedHardwareIds={activeHardwareIds}
              areaM2={draftItemPreview.item?.realAreaM2}
              glassLabel={
                selectedGlass ? `${selectedGlass.name} ${selectedGlass.thicknessMm}mm` : ''
              }
            />

            {/* ITEMS IN QUOTE CART */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                  Itens no Orçamento ({quoteItems.length})
                </h4>
                {quoteItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteItems([]);
                      setEditingItemId(null);
                    }}
                    className="text-xs font-semibold text-neutral-500 hover:text-red-700 cursor-pointer"
                  >
                    Limpar tudo
                  </button>
                )}
              </div>

              {quoteItems.length === 0 ? (
                <div className="rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50/70 p-4 text-center text-xs text-neutral-500">
                  Nenhum item adicionado ainda. Configure ao lado e clique em{' '}
                  <strong className="text-neutral-800">Adicionar Item ao Orçamento</strong>.
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                  {quoteCalculation.result?.calculatedItems.map((calc) => {
                    const rawItem = quoteItems.find((i) => i.id === calc.id);
                    const isBeingEdited = editingItemId === calc.id;
                    return (
                      <div
                        key={calc.id}
                        className={cn(
                          'flex items-center gap-3 rounded-xl border-2 p-2.5 transition-colors',
                          isBeingEdited
                            ? 'border-neutral-950 bg-neutral-50'
                            : 'border-neutral-200 bg-white',
                        )}
                      >
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50">
                          <AssemblySprite
                            preset={calc.preset}
                            glassIdOrName={rawItem?.glassId ?? calc.glassName}
                            size={40}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <strong className="truncate text-sm text-neutral-950">
                              {calc.quantity}x {PRESET_META[calc.preset].shortLabel} ·{' '}
                              {calc.glassName} {calc.thicknessMm}mm
                            </strong>
                          </div>
                          <div className="text-xs text-neutral-500 tabular">
                            {calc.widthMm}×{calc.heightMm}mm ({formatAreaM2(calc.chargeableAreaM2)})
                            {calc.unitHardwareCents > 0 && (
                              <> · Ferr. {formatCentsToBrl(calc.unitHardwareCents)}</>
                            )}
                          </div>
                          <div className="mt-0.5 text-sm font-extrabold text-neutral-950 tabular">
                            {formatCentsToBrl(calc.lineTotalCents)}
                          </div>
                        </div>
                        <div className="flex flex-col gap-1 shrink-0">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 rounded-lg"
                            aria-label="Editar item"
                            onClick={() => handleStartEditItem(calc.id)}
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="destructive"
                            size="icon"
                            className="h-7 w-7 rounded-lg"
                            aria-label="Remover item"
                            onClick={() => handleRemoveItem(calc.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <hr className="border-t-2 border-neutral-100" />

            {/* CLIENT & DISCOUNT */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5 sm:col-span-2">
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

            {/* TOTALS */}
            {quoteCalculation.error ? (
              <p className="text-sm font-medium text-red-700">{quoteCalculation.error}</p>
            ) : (
              <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50/80 p-3.5 space-y-1.5 text-sm tabular">
                <div className="flex justify-between">
                  <span className="text-neutral-600">Subtotal</span>
                  <span className="font-semibold">
                    {formatCentsToBrl(quoteCalculation.result?.subtotalCents ?? 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-neutral-600">Desconto</span>
                  <span className="font-semibold text-neutral-700">
                    -{formatCentsToBrl(quoteCalculation.result?.discountCents ?? 0)}
                  </span>
                </div>
                <div className="flex items-baseline justify-between border-t border-neutral-200 pt-2 mt-1">
                  <strong className="text-base text-neutral-950">Total do Orçamento</strong>
                  <span className="text-2xl font-extrabold tracking-tight text-neutral-950">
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

      {/* SAVED QUOTES TABLE */}
      <section className="space-y-3" aria-label="Orçamentos salvos">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold tracking-tight text-neutral-950">Orçamentos Salvos</h3>
          <span className="text-xs font-semibold text-neutral-500 tabular">
            {quotes.length} {quotes.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>
        {quotes.length === 0 ? (
          <Card className="p-6 text-center text-sm text-neutral-500">
            Nenhum orçamento salvo no momento.
          </Card>
        ) : (
          <div className="overflow-x-auto rounded-2xl border-2 border-neutral-200/90 bg-white shadow-[0_2px_8px_rgba(10,10,10,0.03)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-neutral-200 bg-neutral-50/90 text-xs uppercase tracking-wider text-neutral-600">
                  <th className="px-4 py-3 font-bold">Código</th>
                  <th className="px-4 py-3 font-bold">Cliente</th>
                  <th className="px-4 py-3 font-bold">Itens</th>
                  <th className="px-4 py-3 font-bold">Data</th>
                  <th className="px-4 py-3 font-bold">Status</th>
                  <th className="px-4 py-3 text-right font-bold">Total</th>
                  <th className="px-4 py-3 text-right font-bold">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {quotes.map((quote) => {
                  const statusMeta = STATUS_BADGE[quote.status];
                  return (
                    <tr key={quote.id} className="hover:bg-neutral-50/80 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-neutral-900">
                        {quote.code}
                      </td>
                      <td className="px-4 py-3 font-semibold text-neutral-900">
                        {quote.customerName}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1.5">
                          {quote.items.slice(0, 3).map((item) => (
                            <span
                              key={item.id}
                              title={`${PRESET_META[item.preset].label} (${item.widthMm}×${item.heightMm}mm)`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50"
                            >
                              <AssemblySprite
                                preset={item.preset}
                                glassIdOrName={item.glassId}
                                size={24}
                              />
                            </span>
                          ))}
                          {quote.items.length > 3 && (
                            <span className="text-xs font-semibold text-neutral-500">
                              +{quote.items.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 tabular text-xs text-neutral-500">
                        {formatDateTimePtBr(quote.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right font-bold tabular text-neutral-950">
                        {formatCentsToBrl(quote.totalCents)}
                      </td>
                      <td className="px-4 py-3 text-right">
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
