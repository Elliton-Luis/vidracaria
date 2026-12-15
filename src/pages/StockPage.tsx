import {
  ArrowUpDown,
  Check,
  Minus,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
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
import { calculatePricePerM2FromSheet } from '../domain/quoteCalculator';
import { GlassThicknessMm, StockCategory, StockItem } from '../domain/types';
import { cn } from '../lib/cn';
import { UserRoleType } from '../services/accountStore';
import { CreateStockItemInput } from '../services/api';

interface StockPageProps {
  stock: StockItem[];
  roleType: UserRoleType;
  onAdjustStock: (id: string, delta: number, reason: string) => Promise<StockItem>;
  onCreateStockItem: (input: CreateStockItemInput) => Promise<StockItem>;
  onRenameStockItem: (id: string, name: string) => Promise<StockItem>;
  onDeleteStockItem: (id: string) => Promise<void>;
}

type StatusFilter = 'all' | 'alert' | 'ok' | 'low' | 'zero';
type CategoryFilter = 'all' | StockCategory;
type UnitFilter = 'all' | StockItem['unit'];
type SortOption = 'critical' | 'name_asc' | 'qty_asc' | 'qty_desc' | 'sku_asc';

const CATEGORY_LABELS: Record<StockCategory, string> = {
  chapa: 'Chapa',
  ferragem: 'Ferragem',
  acessorio: 'Acessório',
};

const UNIT_LABELS: Record<StockItem['unit'], string> = {
  m2: 'm²',
  un: 'un',
  kit: 'kit',
  m: 'm',
};

function getStockStatusKey(item: StockItem): 'zero' | 'low' | 'ok' {
  if (item.quantity <= 0) {
    return 'zero';
  }
  if (item.quantity <= item.minQuantity) {
    return 'low';
  }
  return 'ok';
}

function getStockStatus(item: StockItem): {
  label: string;
  variant: 'danger' | 'warning' | 'success';
} {
  const key = getStockStatusKey(item);
  if (key === 'zero') {
    return { label: 'Zerado', variant: 'danger' };
  }
  if (key === 'low') {
    return { label: 'Baixo', variant: 'warning' };
  }
  return { label: 'OK', variant: 'success' };
}

function getCriticalityScore(item: StockItem): number {
  if (item.quantity <= 0) return 0;
  if (item.quantity <= item.minQuantity) return 1;
  return 2;
}

export function StockPage({
  stock,
  roleType,
  onAdjustStock,
  onCreateStockItem,
  onRenameStockItem,
  onDeleteStockItem,
}: StockPageProps) {
  const isAdm = roleType === 'adm';
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [unitFilter, setUnitFilter] = useState<UnitFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('critical');

  const [selectedItemId, setSelectedItemId] = useState<string | null>(stock[0]?.id ?? null);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editingNameInput, setEditingNameInput] = useState('');
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newCategory, setNewCategory] = useState<StockCategory>('chapa');
  const [newUnit, setNewUnit] = useState<StockItem['unit']>('m2');
  const [newQtyInput, setNewQtyInput] = useState('12');
  const [newMinQtyInput, setNewMinQtyInput] = useState('6');
  const [newThicknessMm, setNewThicknessMm] = useState<GlassThicknessMm>(8);
  const [newPriceInput, setNewPriceInput] = useState('');

  const [adjustDirection, setAdjustDirection] = useState<'entrada' | 'saida'>('entrada');
  const [deltaInput, setDeltaInput] = useState('1');
  const [reasonInput, setReasonInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const counts = useMemo(() => {
    let ok = 0;
    let low = 0;
    let zero = 0;
    const byCategory: Record<StockCategory, number> = {
      chapa: 0,
      ferragem: 0,
      acessorio: 0,
    };

    for (const item of stock) {
      const status = getStockStatusKey(item);
      if (status === 'zero') zero += 1;
      else if (status === 'low') low += 1;
      else ok += 1;
      byCategory[item.category] += 1;
    }

    return { total: stock.length, alert: low + zero, ok, low, zero, byCategory };
  }, [stock]);

  const activeFilterCount =
    (statusFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (unitFilter !== 'all' ? 1 : 0) +
    (sortBy !== 'critical' ? 1 : 0);

  const hasActiveFilters = searchQuery.trim() !== '' || activeFilterCount > 0;

  const visibleItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    const filtered = stock.filter((item) => {
      if (normalizedQuery) {
        const matchesName = item.name.toLowerCase().includes(normalizedQuery);
        const matchesSku = item.sku.toLowerCase().includes(normalizedQuery);
        if (!matchesName && !matchesSku) return false;
      }
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (unitFilter !== 'all' && item.unit !== unitFilter) return false;

      if (statusFilter !== 'all') {
        const key = getStockStatusKey(item);
        if (statusFilter === 'alert' && key === 'ok') return false;
        if (statusFilter === 'ok' && key !== 'ok') return false;
        if (statusFilter === 'low' && key !== 'low') return false;
        if (statusFilter === 'zero' && key !== 'zero') return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'critical') {
        const diff = getCriticalityScore(a) - getCriticalityScore(b);
        if (diff !== 0) return diff;
        return a.name.localeCompare(b.name, 'pt-BR');
      }
      if (sortBy === 'qty_asc') return a.quantity - b.quantity;
      if (sortBy === 'qty_desc') return b.quantity - a.quantity;
      if (sortBy === 'sku_asc') return a.sku.localeCompare(b.sku, 'pt-BR');
      return a.name.localeCompare(b.name, 'pt-BR');
    });
  }, [categoryFilter, searchQuery, sortBy, statusFilter, stock, unitFilter]);

  useEffect(() => {
    if (visibleItems.length === 0) {
      setSelectedItemId(null);
      return;
    }
    if (!selectedItemId || !visibleItems.some((item) => item.id === selectedItemId)) {
      setSelectedItemId(visibleItems[0].id);
    }
  }, [selectedItemId, visibleItems]);

  const selectedItem = useMemo(
    () => visibleItems.find((item) => item.id === selectedItemId) ?? visibleItems[0] ?? null,
    [selectedItemId, visibleItems],
  );

  useEffect(() => {
    setIsEditingName(false);
  }, [selectedItem?.id]);

  function handleStartEditName() {
    if (!selectedItem) return;
    setEditingNameInput(selectedItem.name);
    setIsEditingName(true);
    setError(null);
  }

  async function handleSaveEditName(event?: FormEvent) {
    event?.preventDefault();
    if (!selectedItem) return;
    const trimmed = editingNameInput.trim();
    if (!trimmed) {
      setError('O nome do produto não pode ficar vazio.');
      return;
    }
    if (trimmed === selectedItem.name) {
      setIsEditingName(false);
      return;
    }

    setError(null);
    setFeedback(null);
    setIsUpdating(true);
    try {
      const updated = await onRenameStockItem(selectedItem.id, trimmed);
      setIsEditingName(false);
      setFeedback(`Nome atualizado para "${updated.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao renomear produto.');
    } finally {
      setIsUpdating(false);
    }
  }

  function handleResetFilters() {
    setSearchQuery('');
    setStatusFilter('all');
    setCategoryFilter('all');
    setUnitFilter('all');
    setSortBy('critical');
  }

  function handleCategoryForNewProduct(nextCategory: StockCategory) {
    setNewCategory(nextCategory);
    if (nextCategory === 'chapa') {
      setNewUnit('m2');
    } else if (nextCategory === 'ferragem') {
      setNewUnit('un');
    } else {
      setNewUnit('un');
    }
  }

  async function handleCreateProduct(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);

    const quantity = Number(newQtyInput.replace(',', '.'));
    const minQuantity = Number(newMinQtyInput.replace(',', '.'));
    const priceCents = newPriceInput.trim() ? parseBrlInputToCents(newPriceInput) : 0;

    if (!newName.trim()) {
      setError('Informe o nome do produto.');
      return;
    }
    if (!Number.isFinite(quantity) || quantity < 0) {
      setError('Informe um saldo inicial válido (maior ou igual a zero).');
      return;
    }
    if (!Number.isFinite(minQuantity) || minQuantity < 0) {
      setError('Informe um estoque mínimo válido (maior ou igual a zero).');
      return;
    }
    if (priceCents < 0) {
      setError('Informe um preço válido.');
      return;
    }

    setIsUpdating(true);
    try {
      const created = await onCreateStockItem({
        sku: newSku.trim() || undefined,
        name: newName.trim(),
        category: newCategory,
        unit: newUnit,
        quantity,
        minQuantity,
        thicknessMm: newCategory === 'chapa' ? newThicknessMm : undefined,
        sheetPriceCents: newCategory === 'chapa' && priceCents > 0 ? priceCents : undefined,
        unitPriceCents: newCategory !== 'chapa' && priceCents > 0 ? priceCents : undefined,
      });
      setNewName('');
      setNewSku('');
      setNewPriceInput('');
      setNewQtyInput(newCategory === 'chapa' ? '12' : '10');
      setNewMinQtyInput(newCategory === 'chapa' ? '6' : '3');
      setIsCreatingProduct(false);
      setSelectedItemId(created.id);
      setFeedback(
        `Produto "${created.name}" (${created.sku}) cadastrado${
          priceCents > 0 ? ' e disponível no Orçamento/PDV.' : ' no estoque.'
        }`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao cadastrar produto.');
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleDeleteSelected(item: StockItem) {
    setError(null);
    setFeedback(null);
    setIsUpdating(true);
    try {
      await onDeleteStockItem(item.id);
      setFeedback(`Produto "${item.name}" removido do estoque.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao excluir produto.');
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleQuickAdjust(item: StockItem, delta: number) {
    setError(null);
    setFeedback(null);
    setIsUpdating(true);
    try {
      const updated = await onAdjustStock(
        item.id,
        delta,
        delta > 0 ? 'Entrada rápida manual' : 'Baixa rápida manual',
      );
      setFeedback(
        `${updated.name}: saldo atualizado para ${updated.quantity} ${UNIT_LABELS[updated.unit]}.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao ajustar estoque.');
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleCustomAdjust(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);

    if (!selectedItem) return;

    const parsedQty = Math.abs(Number(deltaInput.replace(',', '.')));
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      setError('Informe uma quantidade maior que zero (ex: 5 ou 2,5).');
      return;
    }
    if (!reasonInput.trim()) {
      setError('Informe o motivo da movimentação.');
      return;
    }

    const signedDelta = adjustDirection === 'entrada' ? parsedQty : -parsedQty;

    setIsUpdating(true);
    try {
      const updated = await onAdjustStock(selectedItem.id, signedDelta, reasonInput.trim());
      setFeedback(
        `${updated.name}: ${
          adjustDirection === 'entrada' ? 'entrada' : 'saída'
        } de ${parsedQty} ${UNIT_LABELS[updated.unit]} registrada. Saldo atual: ${updated.quantity} ${UNIT_LABELS[updated.unit]}.`,
      );
      setReasonInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao ajustar estoque.');
    } finally {
      setIsUpdating(false);
    }
  }

  const selectedStatus = selectedItem ? getStockStatus(selectedItem) : null;
  const stockLevelPct = selectedItem
    ? Math.min(100, Math.round((selectedItem.quantity / Math.max(1, selectedItem.minQuantity * 2)) * 100))
    : 0;

  return (
    <div className="space-y-5">
      {/* CLEAN TOP BAR: TITLE + SEARCH + FILTERS TOGGLE */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-extrabold tracking-tight text-neutral-950">Estoque</h2>
          <Badge variant="neutral">{counts.total} itens</Badge>
          {counts.alert > 0 && <Badge variant="warning">{counts.alert} em alerta</Badge>}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-56 sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
              aria-hidden="true"
            />
            <Input
              id="stock-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar SKU ou item..."
              className="pl-9 pr-8 h-10"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Limpar busca"
                onClick={() => setSearchQuery('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-neutral-400 hover:text-neutral-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <Button
            variant={showFilters || activeFilterCount > 0 ? 'default' : 'outline'}
            onClick={() => setShowFilters((prev) => !prev)}
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-xs font-bold tabular">
                {activeFilterCount}
              </span>
            )}
          </Button>

          {isAdm ? (
            <Button
              variant={isCreatingProduct ? 'outline' : 'default'}
              onClick={() => {
                setError(null);
                setIsCreatingProduct((prev) => !prev);
              }}
            >
              {isCreatingProduct ? (
                <>
                  <X className="h-4 w-4" aria-hidden="true" />
                  <span>Fechar</span>
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Novo Produto</span>
                </>
              )}
            </Button>
          ) : (
            <Badge variant="info">Cadastro de itens: ADM</Badge>
          )}
        </div>
      </div>

      {/* COLLAPSIBLE FILTERS DRAWER (1 CLICK TO OPEN) */}
      {showFilters && (
        <Card className="bg-white" aria-label="Filtros do estoque">
          <CardContent className="pt-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Refinar ({visibleItems.length} de {stock.length})
              </span>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleResetFilters}
                  className="h-7 px-2.5 text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Limpar filtros</span>
                </Button>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Status</Label>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por status">
                  <Button
                    variant={statusFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('all')}
                  >
                    Todos ({counts.total})
                  </Button>
                  <Button
                    variant={statusFilter === 'alert' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('alert')}
                  >
                    Em Alerta ({counts.alert})
                  </Button>
                  <Button
                    variant={statusFilter === 'low' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('low')}
                  >
                    Baixo ({counts.low})
                  </Button>
                  <Button
                    variant={statusFilter === 'zero' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('zero')}
                  >
                    Zerado ({counts.zero})
                  </Button>
                  <Button
                    variant={statusFilter === 'ok' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setStatusFilter('ok')}
                  >
                    OK ({counts.ok})
                  </Button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Categoria</Label>
                <div
                  className="flex flex-wrap gap-1.5"
                  role="group"
                  aria-label="Filtrar por categoria"
                >
                  <Button
                    variant={categoryFilter === 'all' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCategoryFilter('all')}
                  >
                    Todas ({counts.total})
                  </Button>
                  <Button
                    variant={categoryFilter === 'chapa' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCategoryFilter('chapa')}
                  >
                    Chapas ({counts.byCategory.chapa})
                  </Button>
                  <Button
                    variant={categoryFilter === 'ferragem' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCategoryFilter('ferragem')}
                  >
                    Ferragens ({counts.byCategory.ferragem})
                  </Button>
                  <Button
                    variant={categoryFilter === 'acessorio' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCategoryFilter('acessorio')}
                  >
                    Acessórios ({counts.byCategory.acessorio})
                  </Button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="stock-unit-filter">Unidade</Label>
                <Select
                  id="stock-unit-filter"
                  value={unitFilter}
                  onChange={(e) => setUnitFilter(e.target.value as UnitFilter)}
                >
                  <option value="all">Todas as unidades</option>
                  <option value="m2">Metro quadrado (m²)</option>
                  <option value="un">Unidade (un)</option>
                  <option value="kit">Kit (kit)</option>
                  <option value="m">Metro linear (m)</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stock-sort" className="inline-flex items-center gap-1">
                  <ArrowUpDown className="h-3 w-3" aria-hidden="true" />
                  <span>Ordenar por</span>
                </Label>
                <Select
                  id="stock-sort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                >
                  <option value="critical">Mais críticos primeiro</option>
                  <option value="name_asc">Nome (A–Z)</option>
                  <option value="qty_asc">Menor saldo</option>
                  <option value="qty_desc">Maior saldo</option>
                  <option value="sku_asc">SKU (A–Z)</option>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {error && (
        <Alert variant="danger" role="alert">
          {error}
        </Alert>
      )}
      {feedback && (
        <Alert variant="success" role="status">
          {feedback}
        </Alert>
      )}

      {/* MASTER-DETAIL: SELECTION BUTTONS LEFT + SELECTED ITEM DETAILS RIGHT */}
      {visibleItems.length === 0 && !isCreatingProduct ? (
        <Card className="p-8 text-center space-y-3">
          <p className="text-sm font-medium text-neutral-600">
            {stock.length === 0
              ? 'Nenhum produto cadastrado no estoque desta conta.'
              : 'Nenhum item encontrado com os filtros aplicados.'}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            {hasActiveFilters && (
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Limpar filtros</span>
              </Button>
            )}
            {isAdm && (
              <Button
                size="sm"
                onClick={() => {
                  setError(null);
                  setIsCreatingProduct(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Cadastrar Primeiro Produto</span>
              </Button>
            )}
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* LEFT: ITEM SELECTION BUTTON LIST */}
          <div
            className="lg:col-span-5 space-y-2 max-h-[68vh] overflow-y-auto pr-0.5"
            role="listbox"
            aria-label="Itens do estoque"
          >
            {visibleItems.map((item) => {
              const isSelected = !isCreatingProduct && selectedItem?.id === item.id;
              const status = getStockStatus(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    setIsCreatingProduct(false);
                    setSelectedItemId(item.id);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3 text-left transition-all cursor-pointer',
                    isSelected
                      ? 'border-neutral-950 bg-white shadow-sm'
                      : 'border-neutral-200/90 bg-white/80 hover:border-neutral-400 hover:bg-white',
                  )}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-neutral-500">
                        {item.sku}
                      </span>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                    <div className="mt-1 truncate text-sm font-bold text-neutral-950">
                      {item.name}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular">
                    <div className="text-sm font-extrabold text-neutral-950">
                      {item.quantity} {UNIT_LABELS[item.unit]}
                    </div>
                    <div className="text-[11px] text-neutral-500">
                      mín. {item.minQuantity}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* RIGHT: CREATE NEW PRODUCT FORM OR SELECTED ITEM DETAIL */}
          {isCreatingProduct ? (
            <Card className="lg:col-span-7 lg:sticky lg:top-24 border-neutral-300/90">
              <CardHeader className="border-b-2 border-neutral-100 pb-4">
                <CardTitle className="text-xl">Cadastrar Novo Produto</CardTitle>
                <p className="text-xs text-neutral-500">
                  Adicione chapas, ferragens ou acessórios personalizados ao seu estoque.
                </p>
              </CardHeader>
              <CardContent className="pt-5">
                <form className="space-y-4" onSubmit={handleCreateProduct}>
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="new-stock-name">Nome / Descrição do Produto</Label>
                      <Input
                        id="new-stock-name"
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Ex: Chapa Temperado Bronze 8mm ou Roldana Dupla"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="new-stock-sku">Código / SKU (opcional)</Label>
                      <Input
                        id="new-stock-sku"
                        type="text"
                        value={newSku}
                        onChange={(e) => setNewSku(e.target.value)}
                        placeholder="Automático se vazio"
                        className="font-mono uppercase"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="new-stock-category">Categoria</Label>
                      <Select
                        id="new-stock-category"
                        value={newCategory}
                        onChange={(e) =>
                          handleCategoryForNewProduct(e.target.value as StockCategory)
                        }
                      >
                        <option value="chapa">Chapa</option>
                        <option value="ferragem">Ferragem</option>
                        <option value="acessorio">Acessório</option>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="new-stock-unit">Unidade de Medida</Label>
                      <Select
                        id="new-stock-unit"
                        value={newUnit}
                        onChange={(e) => setNewUnit(e.target.value as StockItem['unit'])}
                      >
                        <option value="m2">Metro quadrado (m²)</option>
                        <option value="un">Unidade (un)</option>
                        <option value="kit">Kit (kit)</option>
                        <option value="m">Metro linear (m)</option>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="new-stock-qty">
                        Saldo Inicial ({UNIT_LABELS[newUnit]})
                      </Label>
                      <Input
                        id="new-stock-qty"
                        type="text"
                        inputMode="decimal"
                        className="tabular"
                        value={newQtyInput}
                        onChange={(e) => setNewQtyInput(e.target.value)}
                        placeholder="Ex: 12"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="new-stock-min">
                        Estoque Mínimo ({UNIT_LABELS[newUnit]})
                      </Label>
                      <Input
                        id="new-stock-min"
                        type="text"
                        inputMode="decimal"
                        className="tabular"
                        value={newMinQtyInput}
                        onChange={(e) => setNewMinQtyInput(e.target.value)}
                        placeholder="Ex: 6"
                        required
                      />
                    </div>

                    {newCategory === 'chapa' && (
                      <div className="space-y-1.5">
                        <Label htmlFor="new-stock-thickness">Espessura (mm)</Label>
                        <Select
                          id="new-stock-thickness"
                          value={newThicknessMm}
                          onChange={(e) =>
                            setNewThicknessMm(Number(e.target.value) as GlassThicknessMm)
                          }
                        >
                          <option value={4}>4 mm</option>
                          <option value={6}>6 mm</option>
                          <option value={8}>8 mm</option>
                          <option value={10}>10 mm</option>
                          <option value={12}>12 mm</option>
                        </Select>
                      </div>
                    )}

                    <div className="space-y-1.5 sm:col-span-2">
                      <Label htmlFor="new-stock-price">
                        {newCategory === 'chapa'
                          ? 'Valor da Chapa de 6 m² (R$ — opcional, integra no Orçamento)'
                          : `Preço Unitário por ${UNIT_LABELS[newUnit]} (R$ — opcional, integra no Orçamento/PDV)`}
                      </Label>
                      <Input
                        id="new-stock-price"
                        type="text"
                        inputMode="decimal"
                        className="tabular"
                        value={newPriceInput}
                        onChange={(e) => setNewPriceInput(e.target.value)}
                        placeholder={newCategory === 'chapa' ? 'Ex: 840,00' : 'Ex: 45,00'}
                      />
                      {newCategory === 'chapa' &&
                        parseBrlInputToCents(newPriceInput) > 0 && (
                          <p className="text-xs font-semibold text-emerald-800 tabular">
                            Preço calculado do m² (chapa × 2 ÷ 6):{' '}
                            {formatCentsToBrl(
                              calculatePricePerM2FromSheet(parseBrlInputToCents(newPriceInput)),
                            )}
                            /m²
                          </p>
                        )}
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 pt-2">
                    <Button variant="outline" onClick={() => setIsCreatingProduct(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={isUpdating}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{isUpdating ? 'Cadastrando...' : 'Cadastrar Produto'}</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : (
            selectedItem && selectedStatus && (
            <Card className="lg:col-span-7 lg:sticky lg:top-24 border-neutral-300/90">
              <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 border-b-2 border-neutral-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-neutral-500">
                      {selectedItem.sku}
                    </span>
                    <Badge variant="neutral">{CATEGORY_LABELS[selectedItem.category]}</Badge>
                    <Badge variant={selectedStatus.variant}>{selectedStatus.label}</Badge>
                  </div>
                  {isEditingName ? (
                    <form
                      onSubmit={handleSaveEditName}
                      className="mt-1.5 flex flex-wrap items-center gap-1.5"
                    >
                      <Input
                        type="text"
                        value={editingNameInput}
                        onChange={(e) => setEditingNameInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Escape') {
                            setIsEditingName(false);
                          }
                        }}
                        aria-label="Novo nome do produto"
                        className="h-9 max-w-xs text-sm font-bold"
                        autoFocus
                      />
                      <Button
                        type="submit"
                        size="icon"
                        className="h-9 w-9"
                        disabled={isUpdating}
                        aria-label="Salvar novo nome"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-9 w-9"
                        onClick={() => setIsEditingName(false)}
                        aria-label="Cancelar edição do nome"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </form>
                  ) : (
                    <div className="mt-1.5 flex flex-wrap items-center gap-2">
                      <CardTitle className="text-xl">{selectedItem.name}</CardTitle>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 rounded-lg px-2 text-xs text-neutral-700"
                        onClick={handleStartEditName}
                        title="Editar nome do produto"
                        aria-label="Editar nome do produto"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Editar</span>
                      </Button>
                      {isAdm && (
                        <Button
                          variant="destructive"
                          size="sm"
                          className="h-7 rounded-lg px-2 text-xs"
                          disabled={isUpdating}
                          onClick={() => handleDeleteSelected(selectedItem)}
                          title="Excluir produto do estoque"
                          aria-label="Excluir produto do estoque"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Excluir</span>
                        </Button>
                      )}
                    </div>
                  )}
                  <p className="text-xs text-neutral-500 tabular">
                    Atualizado em {formatDateTimePtBr(selectedItem.updatedAt)}
                  </p>
                </div>
                <div className="text-right tabular">
                  <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
                    Saldo Atual
                  </span>
                  <div className="text-3xl font-extrabold text-neutral-950">
                    {selectedItem.quantity}{' '}
                    <span className="text-base font-bold text-neutral-500">
                      {UNIT_LABELS[selectedItem.unit]}
                    </span>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-5 pt-5">
                {/* LEVEL BAR */}
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs font-semibold text-neutral-600 tabular">
                    <span>Nível do estoque</span>
                    <span>
                      Mínimo recomendado: {selectedItem.minQuantity}{' '}
                      {UNIT_LABELS[selectedItem.unit]}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-neutral-100 border border-neutral-200">
                    <div
                      className={cn(
                        'h-full rounded-full transition-all duration-300',
                        selectedStatus.variant === 'danger'
                          ? 'bg-red-600'
                          : selectedStatus.variant === 'warning'
                            ? 'bg-amber-500'
                            : 'bg-emerald-600',
                      )}
                      style={{ width: `${stockLevelPct}%` }}
                    />
                  </div>
                </div>

                {/* QUICK MOVEMENT BUTTONS */}
                <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50/70 p-4 space-y-2.5">
                  <div>
                    <span className="block text-xs font-bold uppercase tracking-wider text-neutral-800">
                      Entrada / Saída Rápida
                    </span>
                    <span className="text-xs text-neutral-500">
                      Altere o saldo imediatamente em 1 clique:
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isUpdating || selectedItem.quantity <= 0}
                      onClick={() => handleQuickAdjust(selectedItem, -1)}
                      className="h-9 border-red-200 text-red-700 hover:border-red-400 hover:bg-red-50"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Dar baixa (1 {UNIT_LABELS[selectedItem.unit]})</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => handleQuickAdjust(selectedItem, 1)}
                      className="h-9 border-emerald-200 text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Adicionar (1 {UNIT_LABELS[selectedItem.unit]})</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isUpdating}
                      onClick={() => handleQuickAdjust(selectedItem, 5)}
                      className="h-9 border-emerald-200 text-emerald-800 hover:border-emerald-400 hover:bg-emerald-50"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Repor (5 {UNIT_LABELS[selectedItem.unit]})</span>
                    </Button>
                  </div>
                </div>

                {/* CUSTOM MOVEMENT FORM FOR SELECTED ITEM */}
                <form className="space-y-3" onSubmit={handleCustomAdjust}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Label>Movimentação com Motivo</Label>
                    <div className="inline-flex rounded-xl border-2 border-neutral-200 bg-neutral-100/70 p-0.5">
                      <button
                        type="button"
                        onClick={() => setAdjustDirection('entrada')}
                        className={cn(
                          'rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer',
                          adjustDirection === 'entrada'
                            ? 'bg-emerald-700 text-white shadow-xs'
                            : 'text-neutral-700 hover:text-neutral-950',
                        )}
                      >
                        + Entrada
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdjustDirection('saida')}
                        className={cn(
                          'rounded-lg px-3 py-1 text-xs font-bold transition-colors cursor-pointer',
                          adjustDirection === 'saida'
                            ? 'bg-red-700 text-white shadow-xs'
                            : 'text-neutral-700 hover:text-neutral-950',
                        )}
                      >
                        − Saída
                      </button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor="stock-delta">
                        Quantidade ({UNIT_LABELS[selectedItem.unit]})
                      </Label>
                      <Input
                        id="stock-delta"
                        type="text"
                        inputMode="decimal"
                        className="tabular"
                        value={deltaInput}
                        onChange={(e) => setDeltaInput(e.target.value)}
                        placeholder="Ex: 5 ou 2,5"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="stock-reason">Motivo</Label>
                      <Input
                        id="stock-reason"
                        type="text"
                        value={reasonInput}
                        onChange={(e) => setReasonInput(e.target.value)}
                        placeholder={
                          adjustDirection === 'entrada'
                            ? 'Ex: Compra do fornecedor'
                            : 'Ex: Quebra ou uso interno'
                        }
                      />
                    </div>
                  </div>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={isUpdating}>
                      {isUpdating
                        ? 'Registrando...'
                        : adjustDirection === 'entrada'
                          ? 'Registrar Entrada'
                          : 'Registrar Saída'}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
            )
          )}
        </div>
      )}
    </div>
  );
}
