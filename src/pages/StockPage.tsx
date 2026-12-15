import { FormEvent, useMemo, useState } from 'react';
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

function getStockStatus(item: StockItem): { label: string; className: string } {
  if (item.quantity <= 0) {
    return { label: 'Zerado', className: 'badge badge-danger' };
  }
  if (item.quantity <= item.minQuantity) {
    return { label: 'Baixo', className: 'badge badge-warning' };
  }
  return { label: 'OK', className: 'badge badge-success' };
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
    <div className="stack-md">
      <div className="row-between">
        <h2 className="page-title" style={{ marginBottom: 0 }}>
          Estoque
        </h2>
        <div className="row-gap">
          <button
            type="button"
            className={`btn btn-sm ${filterMode === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterMode('all')}
          >
            Todos ({stock.length})
          </button>
          <button
            type="button"
            className={`btn btn-sm ${filterMode === 'low' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setFilterMode('low')}
          >
            Baixo / Zerado ({lowCount})
          </button>
        </div>
      </div>

      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
      )}
      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
        </div>
      )}

      <form className="card card-surface stack-sm" onSubmit={handleCustomAdjust}>
        <h3 className="section-title" style={{ marginBottom: 0 }}>
          Ajuste Manual
        </h3>
        <div className="form-grid form-grid-3">
          <div className="field">
            <label htmlFor="stock-item-select">Item</label>
            <select
              id="stock-item-select"
              value={selectedItemId || stock[0]?.id || ''}
              onChange={(e) => setSelectedItemId(e.target.value)}
            >
              {stock.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.sku} — {item.name}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label htmlFor="stock-delta">Variação (+/-)</label>
            <input
              id="stock-delta"
              type="text"
              className="tabular"
              value={deltaInput}
              onChange={(e) => setDeltaInput(e.target.value)}
              placeholder="Ex: 5 ou -2.5"
            />
          </div>
          <div className="field">
            <label htmlFor="stock-reason">Motivo</label>
            <input
              id="stock-reason"
              type="text"
              value={reasonInput}
              onChange={(e) => setReasonInput(e.target.value)}
              placeholder="Ex: Reposição fornecedor"
            />
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={isUpdating}>
            {isUpdating ? 'Aplicando...' : 'Aplicar Ajuste'}
          </button>
        </div>
      </form>

      {visibleItems.length === 0 ? (
        <div className="card text-muted">Nenhum item em alerta de estoque baixo ou zerado.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>SKU</th>
                <th>Item</th>
                <th>Categoria</th>
                <th className="text-right">Atual</th>
                <th className="text-right">Mínimo</th>
                <th>Status</th>
                <th className="text-right">Ajuste Rápido</th>
              </tr>
            </thead>
            <tbody>
              {visibleItems.map((item) => {
                const status = getStockStatus(item);
                return (
                  <tr key={item.id}>
                    <td className="mono">{item.sku}</td>
                    <td>{item.name}</td>
                    <td>{CATEGORY_LABELS[item.category]}</td>
                    <td className="text-right tabular" style={{ fontWeight: 700 }}>
                      {item.quantity} {item.unit}
                    </td>
                    <td className="text-right tabular text-muted">
                      {item.minQuantity} {item.unit}
                    </td>
                    <td>
                      <span className={status.className}>{status.label}</span>
                    </td>
                    <td className="text-right">
                      <div className="row-gap" style={{ justifyContent: 'flex-end' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isUpdating || item.quantity <= 0}
                          aria-label={`Diminuir 1 ${item.name}`}
                          onClick={() => handleQuickAdjust(item, -1)}
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={isUpdating}
                          aria-label={`Adicionar 1 ${item.name}`}
                          onClick={() => handleQuickAdjust(item, 1)}
                        >
                          +1
                        </button>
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
