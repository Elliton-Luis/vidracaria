import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  FileText,
  Minus,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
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
import {
  calculatePricePerM2FromSheet,
  calculateQuote,
  GLASS_SHEET_AREA_M2,
} from '../domain/quoteCalculator';
import {
  AssemblyPreset,
  Catalog,
  Quote,
  QuoteHardwareInput,
  QuoteItemInput,
  QuoteStatus,
} from '../domain/types';
import { cn } from '../lib/cn';
import { UserRoleType } from '../services/accountStore';
import { SaveQuoteInput } from '../services/api';

interface QuotePageProps {
  catalog: Catalog;
  quotes: Quote[];
  roleType: UserRoleType;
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
  roleType,
  onSaveQuote,
  onUpdateQuoteStatus,
  onSendQuoteToPos,
}: QuotePageProps) {
  const isAdm = roleType === 'adm';
  const defaultGlassId = catalog.glasses[0]?.id ?? '';

  const [viewMode, setViewMode] = useState<'simulador' | 'salvos'>('simulador');
  const [selectedQuoteId, setSelectedQuoteId] = useState<string | null>(quotes[0]?.id ?? null);
  const [showHardwarePicker, setShowHardwarePicker] = useState(false);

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

  useEffect(() => {
    if (quotes.length === 0) {
      setSelectedQuoteId(null);
      return;
    }
    if (!selectedQuoteId || !quotes.some((q) => q.id === selectedQuoteId)) {
      setSelectedQuoteId(quotes[0].id);
    }
  }, [quotes, selectedQuoteId]);

  const selectedQuote = useMemo(
    () => quotes.find((q) => q.id === selectedQuoteId) ?? quotes[0] ?? null,
    [quotes, selectedQuoteId],
  );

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
    setShowHardwarePicker(true);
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
    setShowHardwarePicker(false);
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
    setShowHardwarePicker(target.hardware.length > 0);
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
      setSelectedQuoteId(saved.id);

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
    <div className="space-y-6">
      {/* CLEAN TOP BAR WITH VIEW SWITCHER */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">Orçamentos</h2>
          <p className="text-sm text-neutral-600">
            Simule novos itens ou consulte orçamentos salvos em até 2 cliques.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border-2 border-neutral-200 bg-white p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setViewMode('simulador')}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all cursor-pointer',
              viewMode === 'simulador'
                ? 'bg-neutral-950 text-white shadow-xs'
                : 'text-neutral-700 hover:bg-neutral-100',
            )}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Novo Orçamento</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('salvos')}
            className={cn(
              'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all cursor-pointer',
              viewMode === 'salvos'
                ? 'bg-neutral-950 text-white shadow-xs'
                : 'text-neutral-700 hover:bg-neutral-100',
            )}
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            <span>Orçamentos Salvos</span>
            <span
              className={cn(
                'rounded-md px-1.5 py-0.5 text-xs font-bold tabular',
                viewMode === 'salvos'
                  ? 'bg-white/20 text-white'
                  : 'bg-neutral-100 text-neutral-700',
              )}
            >
              {quotes.length}
            </span>
          </button>
        </div>
      </div>

      {formError && (
        <Alert variant="danger" role="alert">
          {formError}
        </Alert>
      )}
      {feedback && (
        <Alert variant="success" role="status">
          <div className="flex flex-wrap items-center justify-between gap-3 w-full">
            <span>{feedback}</span>
            {viewMode === 'simulador' && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewMode('salvos')}
                className="h-7 bg-white"
              >
                Ver salvos
              </Button>
            )}
          </div>
        </Alert>
      )}

      {viewMode === 'simulador' ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* LEFT: SIMULATOR */}
          <Card className="lg:col-span-7" aria-label="Simulador de montagem de item">
            <CardHeader className="flex-row items-center justify-between border-b-2 border-neutral-100 pb-4">
              <CardTitle>
                {editingItemId ? 'Editando Item' : 'Configurar Item'}
              </CardTitle>
              {editingItemId && (
                <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cancelar</span>
                </Button>
              )}
            </CardHeader>

            <CardContent className="space-y-5 pt-5">
              {/* 1. PRESET SPRITES */}
              <div className="space-y-2">
                <Label>Modelo</Label>
                <div
                  className="grid grid-cols-3 gap-2 sm:grid-cols-5"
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
                          'group relative flex flex-col items-center gap-1 rounded-xl border-2 p-2.5 text-center transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950',
                          isSelected
                            ? 'border-neutral-950 bg-neutral-950/[0.03] shadow-xs'
                            : 'border-neutral-200 bg-white hover:border-neutral-400',
                        )}
                      >
                        <AssemblySprite
                          preset={presetKey}
                          glassIdOrName={isSelected ? selectedGlass?.id : undefined}
                          size={42}
                          className="transition-transform group-hover:scale-105"
                        />
                        <span
                          className={cn(
                            'text-xs font-bold',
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

              {/* 2. GLASS PICKER */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Vidro</Label>
                  <span className="text-[11px] font-medium text-neutral-500">
                    Chapa {GLASS_SHEET_AREA_M2}m² · m² = chapa × 2 ÷ 6
                  </span>
                </div>
                <div
                  className="grid grid-cols-1 gap-2 sm:grid-cols-2"
                  role="radiogroup"
                  aria-label="Vidro e Espessura"
                >
                  {catalog.glasses.map((glass) => {
                    const isSelected = glassId === glass.id;
                    const visual = getGlassVisual(glass.id);
                    const m2Price =
                      glass.sheetPriceCents !== undefined
                        ? calculatePricePerM2FromSheet(glass.sheetPriceCents)
                        : glass.pricePerM2Cents;
                    return (
                      <button
                        key={glass.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => setGlassId(glass.id)}
                        className={cn(
                          'flex items-center justify-between gap-2.5 rounded-xl border-2 px-3 py-2 text-left transition-all cursor-pointer',
                          isSelected
                            ? 'border-neutral-950 bg-neutral-950/[0.03]'
                            : 'border-neutral-200 bg-white hover:border-neutral-400',
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="h-7 w-7 shrink-0 rounded-lg border-2 border-neutral-300"
                            style={{ background: visual.swatchBg }}
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <div className="truncate text-sm font-bold text-neutral-950">
                              {glass.name} {glass.thicknessMm}mm
                            </div>
                            <div className="text-xs text-neutral-500 tabular">
                              {formatCentsToBrl(m2Price)}/m²
                              {glass.sheetPriceCents !== undefined && (
                                <> · chapa {formatCentsToBrl(glass.sheetPriceCents)}</>
                              )}
                            </div>
                          </div>
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 shrink-0 text-neutral-950" strokeWidth={3} />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. DIMENSIONS + QUICK SIZES */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Label>Medidas</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {presetMeta.quickSizes.map((size) => {
                      const isCurrentSize =
                        Number(widthInput) === size.widthMm &&
                        Number(heightInput) === size.heightMm;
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
                              : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400',
                          )}
                        >
                          {size.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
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
                  <div className="space-y-1">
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
                  <div className="space-y-1">
                    <Label htmlFor="item-qty">Qtd</Label>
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

              {draftItemPreview.item?.exceedsSingleSheet && (
                <Alert variant="warning" role="status" className="py-2.5 text-xs">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <strong>Acima do limite de 1 chapa (6 m² / 3,00 × 2,00 m):</strong> serão
                    usadas{' '}
                    <strong>{draftItemPreview.item.sheetsPerUnit} chapas por peça</strong> (
                    {draftItemPreview.item.totalSheetsRequired} no total).
                  </div>
                </Alert>
              )}

              {/* 4. COLLAPSIBLE HARDWARE PICKER (1 CLICK TO OPEN) */}
              <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50/50">
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5">
                  <button
                    type="button"
                    onClick={() => setShowHardwarePicker((prev) => !prev)}
                    className="inline-flex items-center gap-2 text-sm font-bold text-neutral-900 cursor-pointer"
                  >
                    <Wrench className="h-4 w-4 text-neutral-600" aria-hidden="true" />
                    <span>Ferragens e Acessórios</span>
                    {activeHardwareIds.length > 0 && (
                      <Badge variant="info">{activeHardwareIds.length} selecionadas</Badge>
                    )}
                    {showHardwarePicker ? (
                      <ChevronUp className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                    )}
                  </button>

                  {presetMeta.recommendedHardware.length > 0 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleApplyRecommendedKit}
                      className="h-7 rounded-lg px-2.5 text-xs bg-white"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Kit recomendado</span>
                    </Button>
                  )}
                </div>

                {showHardwarePicker && (
                  <div className="grid grid-cols-1 gap-2 border-t-2 border-neutral-200 p-3 sm:grid-cols-2">
                    {catalog.hardware.map((hw) => {
                      const qty = selectedHardware[hw.id] ?? 0;
                      const isChecked = qty > 0;
                      return (
                        <div
                          key={hw.id}
                          className={cn(
                            'flex items-center justify-between gap-2 rounded-xl border-2 px-2.5 py-2 transition-all bg-white',
                            isChecked ? 'border-neutral-950' : 'border-neutral-200',
                          )}
                        >
                          <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                            <input
                              type="checkbox"
                              className="h-4 w-4 shrink-0 rounded accent-neutral-950"
                              checked={isChecked}
                              onChange={(e) => handleToggleHardware(hw.id, e.target.checked)}
                            />
                            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50">
                              <HardwareSprite hardwareId={hw.id} size={24} />
                            </div>
                            <div className="min-w-0">
                              <div className="truncate text-xs font-bold text-neutral-900">
                                {hw.name}
                              </div>
                              <div className="text-[11px] text-neutral-500 tabular">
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
                              <span className="w-5 text-center text-xs font-bold tabular">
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
                )}
              </div>

              {/* ADD ITEM ACTION BAR */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-neutral-200 bg-neutral-50/90 p-3.5">
                {draftItemPreview.item ? (
                  <div className="tabular">
                    <div className="text-xs font-medium text-neutral-500">
                      {formatAreaM2(draftItemPreview.item.chargeableAreaM2)}
                      {isMinAreaApplied ? ' (mín.)' : ''} ·{' '}
                      {draftItemPreview.item.totalSheetsRequired}{' '}
                      {draftItemPreview.item.totalSheetsRequired === 1 ? 'chapa' : 'chapas'} ·
                      Vidro {formatCentsToBrl(draftItemPreview.item.unitGlassCents)}
                      {draftItemPreview.item.unitHardwareCents > 0
                        ? ` + Ferr. ${formatCentsToBrl(draftItemPreview.item.unitHardwareCents)}`
                        : ''}
                    </div>
                    <div className="text-lg font-extrabold text-neutral-950">
                      {formatCentsToBrl(draftItemPreview.item.lineTotalCents)}
                    </div>
                  </div>
                ) : (
                  <span className="text-sm font-medium text-red-700">{draftItemPreview.error}</span>
                )}

                <Button
                  onClick={handleAddOrUpdateItem}
                  disabled={Boolean(draftItemPreview.error)}
                >
                  {editingItemId ? (
                    <>
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Atualizar Item</span>
                    </>
                  ) : (
                    <>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>Adicionar Item</span>
                    </>
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* RIGHT: PREVIEW + CART + SAVE */}
          <Card
            className="lg:col-span-5 lg:sticky lg:top-24 border-neutral-300/90 bg-white"
            aria-label="Resumo e prévia do orçamento"
          >
            <CardContent className="space-y-4 pt-5">
              <AssemblyPreviewSvg
                preset={preset}
                widthMm={Number(widthInput)}
                heightMm={Number(heightInput)}
                glassId={selectedGlass?.id}
                thicknessMm={selectedGlass?.thicknessMm}
                selectedHardwareIds={activeHardwareIds}
                areaM2={draftItemPreview.item?.realAreaM2}
                sheetsPerUnit={draftItemPreview.item?.sheetsPerUnit ?? 1}
                glassLabel={
                  selectedGlass ? `${selectedGlass.name} ${selectedGlass.thicknessMm}mm` : ''
                }
              />

              {/* CART ITEMS */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                    Itens ({quoteItems.length})
                  </span>
                  {quoteItems.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuoteItems([]);
                        setEditingItemId(null);
                      }}
                      className="text-xs font-semibold text-neutral-500 hover:text-red-700 cursor-pointer"
                    >
                      Limpar
                    </button>
                  )}
                </div>

                {quoteItems.length === 0 ? (
                  <p className="rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50/70 p-3 text-center text-xs text-neutral-500">
                    Adicione itens ao lado para montar o orçamento.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-0.5">
                    {quoteCalculation.result?.calculatedItems.map((calc) => {
                      const rawItem = quoteItems.find((i) => i.id === calc.id);
                      const isBeingEdited = editingItemId === calc.id;
                      return (
                        <div
                          key={calc.id}
                          className={cn(
                            'flex items-center gap-2.5 rounded-xl border-2 p-2 transition-colors',
                            isBeingEdited
                              ? 'border-neutral-950 bg-neutral-50'
                              : 'border-neutral-200 bg-white',
                          )}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-neutral-200 bg-neutral-50">
                            <AssemblySprite
                              preset={calc.preset}
                              glassIdOrName={rawItem?.glassId ?? calc.glassName}
                              size={34}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="truncate text-xs font-bold text-neutral-950">
                              {calc.quantity}x {PRESET_META[calc.preset].shortLabel} ·{' '}
                              {calc.glassName} {calc.thicknessMm}mm
                            </div>
                            <div className="flex items-center justify-between text-xs tabular">
                              <span className="text-neutral-500">
                                {calc.widthMm}×{calc.heightMm}mm
                              </span>
                              <strong className="text-neutral-950">
                                {formatCentsToBrl(calc.lineTotalCents)}
                              </strong>
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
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

              {quoteItems.length > 0 && (
                <>
                  <hr className="border-t-2 border-neutral-100" />
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="quote-customer">Cliente</Label>
                      <Input
                        id="quote-customer"
                        type="text"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Nome do cliente"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="quote-discount">Desconto</Label>
                      <Input
                        id="quote-discount"
                        type="text"
                        inputMode="decimal"
                        className="tabular"
                        value={isAdm ? discountInput : '0,00'}
                        disabled={!isAdm}
                        title={!isAdm ? 'Apenas ADM pode aplicar descontos' : undefined}
                        onChange={(e) => setDiscountInput(e.target.value)}
                      />
                    </div>
                  </div>

                  {quoteCalculation.error ? (
                    <p className="text-sm font-medium text-red-700">{quoteCalculation.error}</p>
                  ) : (
                    <div className="flex items-baseline justify-between rounded-xl border-2 border-neutral-200 bg-neutral-50/80 px-3.5 py-2.5 tabular">
                      <span className="text-sm font-bold text-neutral-700">Total</span>
                      <span className="text-2xl font-extrabold text-neutral-950">
                        {formatCentsToBrl(quoteCalculation.result?.totalCents ?? 0)}
                      </span>
                    </div>
                  )}

                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      variant="outline"
                      className="flex-1"
                      disabled={isSaving}
                      onClick={() => handleSave(false)}
                    >
                      {isSaving ? 'Salvando...' : 'Salvar'}
                    </Button>
                    <Button className="flex-1" disabled={isSaving} onClick={() => handleSave(true)}>
                      <span>Enviar p/ PDV</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        /* SAVED QUOTES: MASTER-DETAIL (SELECTION BUTTONS LEFT, SELECTED DETAILS RIGHT) */
        quotes.length === 0 ? (
          <Card className="p-8 text-center space-y-3">
            <p className="text-sm text-neutral-600">Nenhum orçamento salvo no momento.</p>
            <div>
              <Button onClick={() => setViewMode('simulador')}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Criar Primeiro Orçamento</span>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
            {/* LEFT: SELECTION BUTTON LIST */}
            <div
              className="lg:col-span-5 space-y-2"
              role="listbox"
              aria-label="Lista de orçamentos salvos"
            >
              {quotes.map((quote) => {
                const isSelected = selectedQuote?.id === quote.id;
                const statusMeta = STATUS_BADGE[quote.status];
                return (
                  <button
                    key={quote.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => setSelectedQuoteId(quote.id)}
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
                          {quote.code}
                        </span>
                        <Badge variant={statusMeta.variant}>{statusMeta.label}</Badge>
                      </div>
                      <div className="mt-1 truncate text-sm font-bold text-neutral-950">
                        {quote.customerName}
                      </div>
                      <div className="text-xs text-neutral-500 tabular">
                        {quote.items.length} {quote.items.length === 1 ? 'item' : 'itens'} ·{' '}
                        {formatDateTimePtBr(quote.createdAt)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-base font-extrabold text-neutral-950 tabular">
                        {formatCentsToBrl(quote.totalCents)}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* RIGHT: SELECTED QUOTE DETAILS */}
            {selectedQuote && (
              <Card className="lg:col-span-7 lg:sticky lg:top-24 border-neutral-300/90">
                <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 border-b-2 border-neutral-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-neutral-500">
                        {selectedQuote.code}
                      </span>
                      <Badge variant={STATUS_BADGE[selectedQuote.status].variant}>
                        {STATUS_BADGE[selectedQuote.status].label}
                      </Badge>
                    </div>
                    <CardTitle className="mt-1 text-xl">{selectedQuote.customerName}</CardTitle>
                    <p className="text-xs text-neutral-500 tabular">
                      Criado em {formatDateTimePtBr(selectedQuote.createdAt)}
                    </p>
                  </div>
                  <div className="text-right tabular">
                    <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Total
                    </span>
                    <div className="text-2xl font-extrabold text-neutral-950">
                      {formatCentsToBrl(selectedQuote.totalCents)}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4 pt-5">
                  <div className="space-y-2.5">
                    <Label>Itens do Orçamento ({selectedQuote.calculatedItems.length})</Label>
                    {selectedQuote.calculatedItems.map((calc) => {
                      const rawItem = selectedQuote.items.find((i) => i.id === calc.id);
                      return (
                        <div
                          key={calc.id}
                          className="flex items-center gap-3 rounded-xl border-2 border-neutral-200 bg-neutral-50/50 p-3"
                        >
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-neutral-200 bg-white">
                            <AssemblySprite
                              preset={calc.preset}
                              glassIdOrName={rawItem?.glassId ?? calc.glassName}
                              size={40}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-bold text-neutral-950">
                              {calc.quantity}x {PRESET_META[calc.preset].label} — {calc.glassName}{' '}
                              {calc.thicknessMm}mm
                            </div>
                            <div className="text-xs text-neutral-500 tabular">
                              {calc.widthMm}×{calc.heightMm}mm ({formatAreaM2(calc.chargeableAreaM2)}
                              ) · Vidro {formatCentsToBrl(calc.unitGlassCents)}
                              {calc.unitHardwareCents > 0
                                ? ` + Ferr. ${formatCentsToBrl(calc.unitHardwareCents)}`
                                : ''}
                            </div>
                          </div>
                          <div className="text-sm font-extrabold text-neutral-950 tabular">
                            {formatCentsToBrl(calc.lineTotalCents)}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50/80 p-3.5 space-y-1 text-sm tabular">
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Subtotal</span>
                      <span className="font-semibold">
                        {formatCentsToBrl(selectedQuote.subtotalCents)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-neutral-600">Desconto</span>
                      <span className="font-semibold">
                        -{formatCentsToBrl(selectedQuote.discountCents)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2 pt-1">
                    {selectedQuote.status === 'rascunho' &&
                      (isAdm ? (
                        <Button
                          variant="outline"
                          onClick={() => onUpdateQuoteStatus(selectedQuote.id, 'aprovado')}
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Aprovar Orçamento</span>
                        </Button>
                      ) : (
                        <Badge variant="warning">Aprovação restrita ao ADM</Badge>
                      ))}
                    {selectedQuote.status !== 'convertido' && (
                      <Button onClick={() => onSendQuoteToPos(selectedQuote)}>
                        <span>Enviar para PDV</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )
      )}
    </div>
  );
}
