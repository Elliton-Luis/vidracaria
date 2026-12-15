import { FormEvent, useState } from 'react';
import { formatCentsToBrl, formatDateTimePtBr, parseBrlInputToCents } from '../domain/formatters';
import { CashFlowEntry, CashFlowType, FinancialSummary } from '../domain/types';

interface FinancialPageProps {
  cashFlow: CashFlowEntry[];
  summary: FinancialSummary;
  onAddEntry: (input: Omit<CashFlowEntry, 'id' | 'createdAt'>) => Promise<CashFlowEntry>;
}

export function FinancialPage({ cashFlow, summary, onAddEntry }: FinancialPageProps) {
  const [type, setType] = useState<CashFlowType>('saida');
  const [category, setCategory] = useState('Despesa Operacional');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setFeedback(null);

    const amountCents = parseBrlInputToCents(amountInput);
    if (amountCents <= 0) {
      setError('Informe um valor maior que zero.');
      return;
    }
    if (!category.trim() || !description.trim()) {
      setError('Categoria e descrição são obrigatórias.');
      return;
    }

    setIsSaving(true);
    try {
      await onAddEntry({
        type,
        category: category.trim(),
        description: description.trim(),
        amountCents,
      });
      setDescription('');
      setAmountInput('');
      setFeedback('Lançamento registrado no fluxo de caixa.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao registrar lançamento.');
    } finally {
      setIsSaving(false);
    }
  }

  const isNegativeBalance = summary.balanceCents < 0;

  return (
    <div className="stack-md">
      <h2 className="page-title">Financeiro — Fluxo de Caixa</h2>

      <div className="summary-grid" aria-label="Resumo financeiro">
        <div className="card">
          <div className="text-muted" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
            Entradas
          </div>
          <p className="metric-value" style={{ color: 'var(--status-success)' }}>
            {formatCentsToBrl(summary.totalInCents)}
          </p>
        </div>
        <div className="card">
          <div className="text-muted" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
            Saídas
          </div>
          <p className="metric-value" style={{ color: 'var(--status-danger)' }}>
            {formatCentsToBrl(summary.totalOutCents)}
          </p>
        </div>
        <div className="card card-surface">
          <div className="text-muted" style={{ fontSize: '0.875rem', fontWeight: 600 }}>
            Saldo Atual {isNegativeBalance ? '(Negativo)' : ''}
          </div>
          <p
            className="metric-value"
            style={{ color: isNegativeBalance ? 'var(--status-danger)' : 'var(--text-primary)' }}
          >
            {formatCentsToBrl(summary.balanceCents)}
          </p>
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

      <form className="card stack-sm" onSubmit={handleSubmit}>
        <h3 className="section-title" style={{ marginBottom: 0 }}>
          Novo Lançamento Manual
        </h3>
        <div className="form-grid form-grid-2">
          <div className="field">
            <label htmlFor="cf-type">Tipo</label>
            <select
              id="cf-type"
              value={type}
              onChange={(e) => setType(e.target.value as CashFlowType)}
            >
              <option value="entrada">Entrada</option>
              <option value="saida">Saída</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="cf-category">Categoria</label>
            <input
              id="cf-category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Ex: Compra de Chapas, Frete"
            />
          </div>
          <div className="field">
            <label htmlFor="cf-desc">Descrição</label>
            <input
              id="cf-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ex: Pagamento entrega obra centro"
            />
          </div>
          <div className="field">
            <label htmlFor="cf-amount">Valor (R$)</label>
            <input
              id="cf-amount"
              type="text"
              inputMode="decimal"
              className="tabular"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value)}
              placeholder="150,00"
            />
          </div>
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button type="submit" className="btn btn-primary" disabled={isSaving}>
            {isSaving ? 'Registrando...' : 'Registrar Lançamento'}
          </button>
        </div>
      </form>

      <section className="stack-sm" aria-label="Extrato de lançamentos">
        <h3 className="section-title">Extrato</h3>
        {cashFlow.length === 0 ? (
          <div className="card text-muted">Nenhum lançamento registrado.</div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Data</th>
                  <th>Tipo</th>
                  <th>Categoria</th>
                  <th>Descrição</th>
                  <th className="text-right">Valor</th>
                </tr>
              </thead>
              <tbody>
                {cashFlow.map((entry) => (
                  <tr key={entry.id}>
                    <td className="tabular text-muted">{formatDateTimePtBr(entry.createdAt)}</td>
                    <td>
                      <span
                        className={
                          entry.type === 'entrada' ? 'badge badge-success' : 'badge badge-danger'
                        }
                      >
                        {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                      </span>
                    </td>
                    <td>{entry.category}</td>
                    <td>{entry.description}</td>
                    <td
                      className="text-right tabular"
                      style={{
                        fontWeight: 700,
                        color:
                          entry.type === 'entrada'
                            ? 'var(--status-success)'
                            : 'var(--status-danger)',
                      }}
                    >
                      {entry.type === 'entrada' ? '+' : '-'}
                      {formatCentsToBrl(entry.amountCents)}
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
