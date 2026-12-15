import { Plus, TrendingDown, TrendingUp, Wallet, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { DailyStatementCard } from '../components/DailyStatementCard';
import { MonthlyCashFlowChart } from '../components/MonthlyCashFlowChart';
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
import { cn } from '../lib/cn';

interface FinancialPageProps {
  companyName: string;
  cashFlow: CashFlowEntry[];
  summary: FinancialSummary;
  onAddEntry: (input: Omit<CashFlowEntry, 'id' | 'createdAt'>) => Promise<CashFlowEntry>;
}

export function FinancialPage({
  companyName,
  cashFlow,
  summary,
  onAddEntry,
}: FinancialPageProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | CashFlowType>('all');
  const [selectedEntryId, setSelectedEntryId] = useState<string | null>(cashFlow[0]?.id ?? null);
  const [isCreating, setIsCreating] = useState(false);

  const [type, setType] = useState<CashFlowType>('saida');
  const [category, setCategory] = useState('Despesa Operacional');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const visibleEntries = useMemo(() => {
    if (typeFilter === 'all') return cashFlow;
    return cashFlow.filter((entry) => entry.type === typeFilter);
  }, [cashFlow, typeFilter]);

  useEffect(() => {
    if (visibleEntries.length === 0) {
      setSelectedEntryId(null);
      return;
    }
    if (!selectedEntryId || !visibleEntries.some((entry) => entry.id === selectedEntryId)) {
      setSelectedEntryId(visibleEntries[0].id);
    }
  }, [selectedEntryId, visibleEntries]);

  const selectedEntry = useMemo(
    () => visibleEntries.find((e) => e.id === selectedEntryId) ?? visibleEntries[0] ?? null,
    [selectedEntryId, visibleEntries],
  );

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
      const created = await onAddEntry({
        type,
        category: category.trim(),
        description: description.trim(),
        amountCents,
      });
      setDescription('');
      setAmountInput('');
      setSelectedEntryId(created.id);
      setIsCreating(false);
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xl font-extrabold tracking-tight text-neutral-950">Financeiro</h2>
          <Badge variant="neutral">{cashFlow.length} lançamentos</Badge>
        </div>

        <Button
          variant={isCreating ? 'outline' : 'default'}
          onClick={() => setIsCreating((prev) => !prev)}
        >
          {isCreating ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Fechar Formulário</span>
            </>
          ) : (
            <>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Novo Lançamento</span>
            </>
          )}
        </Button>
      </div>

      {/* COMPACT KPI STRIP */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label="Resumo financeiro">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-neutral-500">
            <span>Entradas</span>
            <TrendingUp className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-emerald-800 tabular">
            {formatCentsToBrl(summary.totalInCents)}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-neutral-500">
            <span>Saídas</span>
            <TrendingDown className="h-4 w-4 text-red-700" aria-hidden="true" />
          </div>
          <p className="mt-1.5 text-2xl font-extrabold text-red-700 tabular">
            {formatCentsToBrl(summary.totalOutCents)}
          </p>
        </Card>

        <Card className="border-neutral-900 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-neutral-500">
            <span>Saldo Atual</span>
            <Wallet className="h-4 w-4 text-neutral-900" aria-hidden="true" />
          </div>
          <p
            className={`mt-1.5 text-2xl font-extrabold tabular ${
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

      {/* CHART.JS MONTHLY GAINS VS COSTS BAR CHART */}
      <MonthlyCashFlowChart cashFlow={cashFlow} />

      {/* MASTER-DETAIL: SELECTION LIST LEFT + SELECTED ENTRY OR NEW FORM RIGHT */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar lançamentos">
            <Button
              variant={typeFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTypeFilter('all')}
            >
              Todos ({cashFlow.length})
            </Button>
            <Button
              variant={typeFilter === 'entrada' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTypeFilter('entrada')}
            >
              Entradas
            </Button>
            <Button
              variant={typeFilter === 'saida' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTypeFilter('saida')}
            >
              Saídas
            </Button>
          </div>

          {visibleEntries.length === 0 ? (
            <Card className="p-6 text-center text-sm text-neutral-500">
              Nenhum lançamento encontrado.
            </Card>
          ) : (
            <div
              className="space-y-2 max-h-[60vh] overflow-y-auto pr-0.5"
              role="listbox"
              aria-label="Extrato de lançamentos"
            >
              {visibleEntries.map((entry) => {
                const isSelected = !isCreating && selectedEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setIsCreating(false);
                      setSelectedEntryId(entry.id);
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
                        <Badge variant={entry.type === 'entrada' ? 'success' : 'danger'}>
                          {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                        </Badge>
                        <span className="truncate text-xs font-semibold text-neutral-500">
                          {entry.category}
                        </span>
                      </div>
                      <div className="mt-1 truncate text-sm font-bold text-neutral-950">
                        {entry.description}
                      </div>
                    </div>
                    <div
                      className={cn(
                        'text-sm font-extrabold tabular shrink-0',
                        entry.type === 'entrada' ? 'text-emerald-800' : 'text-red-700',
                      )}
                    >
                      {entry.type === 'entrada' ? '+' : '-'}
                      {formatCentsToBrl(entry.amountCents)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT PANE: EITHER NEW ENTRY FORM OR SELECTED ENTRY DETAIL */}
        <div className="lg:col-span-7 lg:sticky lg:top-24">
          {isCreating ? (
            <Card className="border-neutral-300/90">
              <CardHeader className="border-b-2 border-neutral-100 pb-4">
                <CardTitle>Novo Lançamento Manual</CardTitle>
              </CardHeader>
              <CardContent className="pt-5">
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
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => setIsCreating(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" disabled={isSaving}>
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>{isSaving ? 'Registrando...' : 'Registrar Lançamento'}</span>
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          ) : selectedEntry ? (
            <Card className="border-neutral-300/90">
              <CardHeader className="flex-row flex-wrap items-start justify-between gap-3 border-b-2 border-neutral-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant={selectedEntry.type === 'entrada' ? 'success' : 'danger'}>
                      {selectedEntry.type === 'entrada' ? 'Entrada' : 'Saída'}
                    </Badge>
                    <Badge variant="neutral">{selectedEntry.category}</Badge>
                  </div>
                  <CardTitle className="mt-1.5 text-xl">{selectedEntry.description}</CardTitle>
                </div>
                <div
                  className={cn(
                    'text-2xl font-extrabold tabular',
                    selectedEntry.type === 'entrada' ? 'text-emerald-800' : 'text-red-700',
                  )}
                >
                  {selectedEntry.type === 'entrada' ? '+' : '-'}
                  {formatCentsToBrl(selectedEntry.amountCents)}
                </div>
              </CardHeader>

              <CardContent className="pt-5 space-y-3 text-sm">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50/70 p-3.5">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Data e Hora
                    </span>
                    <strong className="mt-0.5 block text-neutral-950 tabular">
                      {formatDateTimePtBr(selectedEntry.createdAt)}
                    </strong>
                  </div>
                  <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50/70 p-3.5">
                    <span className="block text-xs font-semibold uppercase tracking-wide text-neutral-500">
                      Origem
                    </span>
                    <strong className="mt-0.5 block text-neutral-950">
                      {selectedEntry.saleId ? 'Automática (Venda PDV)' : 'Lançamento Manual'}
                    </strong>
                  </div>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="p-8 text-center text-sm text-neutral-500">
              Selecione um lançamento ao lado ou clique em <strong>Novo Lançamento</strong>.
            </Card>
          )}
        </div>
      </div>

      {/* DAILY STATEMENT & SHAREABLE IMAGE GENERATOR */}
      <DailyStatementCard companyName={companyName} cashFlow={cashFlow} />
    </div>
  );
}
