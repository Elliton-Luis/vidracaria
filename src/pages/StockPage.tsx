import { Minus, Plus } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { Alert } from '../components/ui/alert';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Input, Label, Select } from '../components/ui/input';
import { StockCategory, StockItem } from '../domain/types';

interface StockPageProps {
  stock: StockItem[];
  onAdjustStock: (id: string, delta: number, reason: string) => Promise<StockItem>;
}

const CATEGORY_LABELS: Record<StockCategory, string> = {
  chapa: 'Chapa',
  ferragem: 'Ferragem',
  acessorio: 'Acessório',
};

function getStockStatus(item: StockItem): {
  label: string;
  variant: 'danger' | 'warning' | 'success';
} {
  if (item.quantity <= 0) {
    return { label: 'Zerado', variant: 'danger' };
  }
  if (item.quantity <= item.minQuantity) {
    return { label: 'Baixo', variant: 'warning' };
  }
  return { label: 'OK', variant: 'success' };
}

export function StockPage({ stock, onAdjustStock }: StockPageProps) {
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [selectedItemId, setSelectedItemId] = useState(stock[0]?.id ?? '');
  const [deltaInput, setDeltaInput] = useState('1');
  const [reasonInput, setReasonInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const lowCount = useMemo(
    () => stock.filter((item) => item.quantity <= item.minQuantity).length,
    [stock],
  );

  const visibleItems = useMemo(() => {
    if (filterMode === 'low') {
      return stock.filter((item) => item.quantity <= item.minQuantity);
    }
    return stock;
  }, [filterMode, stock]);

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
      setFeedback(`${updated.name}: saldo atualizado para ${updated.quantity} ${updated.unit}.`);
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

    const parsedDelta = Number(deltaInput.replace(',', '.'));
    if (!Number.isFinite(parsedDelta) || parsedDelta === 0) {
      setError('Informe uma variação numérica diferente de zero (ex: 5 ou -2.5).');
      return;
    }
    if (!reasonInput.trim()) {
      setError('Informe o motivo do ajuste.');
      return;
    }

    const targetId = selectedItemId || stock[0]?.id;
    if (!targetId) {
      return;
    }

    setIsUpdating(true);
    try {
      const updated = await onAdjustStock(targetId, parsedDelta, reasonInput.trim());
      setFeedback(`${updated.name}: saldo atualizado para ${updated.quantity} ${updated.unit}.`);
      setReasonInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao ajustar estoque.');
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">Estoque</h2>
          <p className="text-sm text-neutral-600">
            Controle de chapas, ferragens e acessórios com alertas automáticos de reposição.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filterMode === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterMode('all')}
          >
            Todos ({stock.length})
          </Button>
          <Button
            variant={filterMode === 'low' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterMode('low')}
          >
            Baixo / Zerado ({lowCount})
          </Button>
        </div>
      </div>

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

      <Card className="bg-white">
        <CardHeader>
          <CardTitle>Ajuste Manual</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleCustomAdjust}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="stock-item-select">Item</Label>
                <Select
                  id="stock-item-select"
                  value={selectedItemId || stock[0]?.id || ''}
                  onChange={(e) => setSelectedItemId(e.target.value)}
                >
                  {stock.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.sku} — {item.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stock-delta">Variação (+/-)</Label>
                <Input
                  id="stock-delta"
                  type="text"
                  className="tabular"
                  value={deltaInput}
                  onChange={(e) => setDeltaInput(e.target.value)}
                  placeholder="Ex: 5 ou -2.5"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="stock-reason">Motivo</Label>
                <Input
                  id="stock-reason"
                  type="text"
                  value={reasonInput}
                  onChange={(e) => setReasonInput(e.target.value)}
                  placeholder="Ex: Reposição fornecedor"
                />
              </div>
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={isUpdating}>
                {isUpdating ? 'Aplicando...' : 'Aplicar Ajuste'}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {visibleItems.length === 0 ? (
        <Card className="p-4 text-sm text-neutral-500">
          Nenhum item em alerta de estoque baixo ou zerado.
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-2xl border-2 border-neutral-200/90 bg-white shadow-[0_2px_8px_rgba(10,10,10,0.03)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-neutral-200 bg-neutral-50/90 text-xs uppercase tracking-wider text-neutral-600">
                <th className="px-4 py-3 font-bold">SKU</th>
                <th className="px-4 py-3 font-bold">Item</th>
                <th className="px-4 py-3 font-bold">Categoria</th>
                <th className="px-4 py-3 text-right font-bold">Atual</th>
                <th className="px-4 py-3 text-right font-bold">Mínimo</th>
                <th className="px-4 py-3 font-bold">Status</th>
                <th className="px-4 py-3 text-right font-bold">Ajuste Rápido</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {visibleItems.map((item) => {
                const status = getStockStatus(item);
                return (
                  <tr key={item.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-2.5 font-mono text-xs font-semibold">{item.sku}</td>
                    <td className="px-4 py-2.5 font-medium text-neutral-900">{item.name}</td>
                    <td className="px-4 py-2.5 text-neutral-600">
                      {CATEGORY_LABELS[item.category]}
                    </td>
                    <td className="px-4 py-2.5 text-right font-bold tabular">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular text-neutral-500">
                      {item.minQuantity} {item.unit}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isUpdating || item.quantity <= 0}
                          aria-label={`Diminuir 1 ${item.name}`}
                          onClick={() => handleQuickAdjust(item, -1)}
                        >
                          <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>1</span>
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          disabled={isUpdating}
                          aria-label={`Adicionar 1 ${item.name}`}
                          onClick={() => handleQuickAdjust(item, 1)}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>1</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
