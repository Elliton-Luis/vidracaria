import { Plus, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { FormEvent, useState } from 'react';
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
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-extrabold tracking-tight text-neutral-950">
          Financeiro — Fluxo de Caixa
        </h2>
        <p className="text-sm text-neutral-600">
          Entradas automáticas do PDV e lançamentos manuais de despesas ou receitas.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3" aria-label="Resumo financeiro">
        <Card className="p-5">
          <div className="flex items-center justify-between text-sm font-medium text-neutral-600">
            <span>Entradas</span>
            <TrendingUp className="h-4 w-4 text-green-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-green-800 tabular">
            {formatCentsToBrl(summary.totalInCents)}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between text-sm font-medium text-neutral-600">
            <span>Saídas</span>
            <TrendingDown className="h-4 w-4 text-red-700" aria-hidden="true" />
          </div>
          <p className="mt-2 text-2xl font-bold text-red-700 tabular">
            {formatCentsToBrl(summary.totalOutCents)}
          </p>
        </Card>

        <Card className="border-neutral-900 bg-white p-5">
          <div className="flex items-center justify-between text-sm font-medium text-neutral-600">
            <span>Saldo Atual {isNegativeBalance ? '(Negativo)' : ''}</span>
            <Wallet className="h-4 w-4 text-neutral-900" aria-hidden="true" />
          </div>
          <p
            className={`mt-2 text-2xl font-bold tabular ${
              isNegativeBalance ? 'text-red-700' : 'text-neutral-950'
            }`}
          >
            {formatCentsToBrl(summary.balanceCents)}
          </p>
        </Card>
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

      <Card>
        <CardHeader>
          <CardTitle>Novo Lançamento Manual</CardTitle>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="cf-type">Tipo</Label>
                <Select
                  id="cf-type"
                  value={type}
                  onChange={(e) => setType(e.target.value as CashFlowType)}
                >
                  <option value="entrada">Entrada</option>
                  <option value="saida">Saída</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cf-category">Categoria</Label>
                <Input
                  id="cf-category"
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  placeholder="Ex: Compra de Chapas, Frete"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cf-desc">Descrição</Label>
                <Input
                  id="cf-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Pagamento entrega obra centro"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cf-amount">Valor (R$)</Label>
                <Input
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
            <div className="flex justify-end">
              <Button type="submit" disabled={isSaving}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{isSaving ? 'Registrando...' : 'Registrar Lançamento'}</span>
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <section className="space-y-3" aria-label="Extrato de lançamentos">
        <h3 className="text-lg font-semibold text-neutral-950">Extrato</h3>
        {cashFlow.length === 0 ? (
          <Card className="p-4 text-sm text-neutral-500">Nenhum lançamento registrado.</Card>
        ) : (
          <div className="overflow-x-auto rounded-2xl border-2 border-neutral-200/90 bg-white shadow-[0_2px_8px_rgba(10,10,10,0.03)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b-2 border-neutral-200 bg-neutral-50/90 text-xs uppercase tracking-wider text-neutral-600">
                  <th className="px-4 py-3 font-bold">Data</th>
                  <th className="px-4 py-3 font-bold">Tipo</th>
                  <th className="px-4 py-3 font-bold">Categoria</th>
                  <th className="px-4 py-3 font-bold">Descrição</th>
                  <th className="px-4 py-3 text-right font-bold">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200">
                {cashFlow.map((entry) => (
                  <tr key={entry.id} className="hover:bg-neutral-50/70">
                    <td className="px-4 py-2.5 tabular text-neutral-500">
                      {formatDateTimePtBr(entry.createdAt)}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge variant={entry.type === 'entrada' ? 'success' : 'danger'}>
                        {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 font-medium text-neutral-800">{entry.category}</td>
                    <td className="px-4 py-2.5 text-neutral-700">{entry.description}</td>
                    <td
                      className={`px-4 py-2.5 text-right font-bold tabular ${
                        entry.type === 'entrada' ? 'text-green-800' : 'text-red-700'
                      }`}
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
