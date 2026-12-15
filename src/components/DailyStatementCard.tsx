import { Calendar, Download, Image as ImageIcon, TrendingDown, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatCentsToBrl } from '../domain/formatters';
import { CashFlowEntry } from '../domain/types';
import { cn } from '../lib/cn';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input, Label } from './ui/input';

interface DailyStatementCardProps {
  companyName: string;
  cashFlow: CashFlowEntry[];
}

function toLocalDateKey(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(0, 10);
  }
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getTodayDateKey(): string {
  return toLocalDateKey(new Date().toISOString());
}

function formatDateKeyPtBr(dateKey: string): string {
  const [y, m, d] = dateKey.split('-');
  if (!y || !m || !d) return dateKey;
  return `${d}/${m}/${y}`;
}

function formatTimePtBr(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function renderDailyReportCanvas(params: {
  companyName: string;
  dateLabel: string;
  totalInCents: number;
  totalOutCents: number;
  balanceCents: number;
  entries: CashFlowEntry[];
}): string {
  const { companyName, dateLabel, totalInCents, totalOutCents, balanceCents, entries } = params;
  const width = 960;
  const rowHeight = 52;
  const visibleEntries = entries.slice(0, 14);
  const listHeight = Math.max(1, visibleEntries.length) * rowHeight + 68;
  const height = 370 + listHeight;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(scale, scale);

  // Page background
  ctx.fillStyle = '#f6f7f9';
  ctx.fillRect(0, 0, width, height);

  // Outer premium card
  const pad = 32;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 24);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#171717';
  ctx.stroke();

  // Header band
  ctx.fillStyle = '#0a0a0a';
  ctx.font = '800 28px Inter, system-ui, sans-serif';
  ctx.fillText(companyName, 64, 92);

  ctx.fillStyle = '#525252';
  ctx.font = '600 15px Inter, system-ui, sans-serif';
  ctx.fillText('FECHAMENTO DIÁRIO DE CAIXA', 64, 118);

  // Date pill on right
  drawRoundedRect(ctx, width - 250, 62, 186, 48, 12);
  ctx.fillStyle = '#f5f5f5';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#d4d4d4';
  ctx.stroke();
  ctx.fillStyle = '#0a0a0a';
  ctx.font = '700 18px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(dateLabel, width - 157, 92);
  ctx.textAlign = 'left';

  // Divider
  ctx.strokeStyle = '#e5e5e5';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 142);
  ctx.lineTo(width - 64, 142);
  ctx.stroke();

  // 3 KPI boxes
  const cardW = (width - 128 - 32) / 3;
  const kpiY = 166;
  const kpiH = 104;

  const kpis = [
    {
      label: 'RECEBIDO (ENTRADAS)',
      value: formatCentsToBrl(totalInCents),
      bg: '#ecfdf5',
      border: '#6ee7b7',
      text: '#065f46',
    },
    {
      label: 'DESPESAS (SAÍDAS)',
      value: formatCentsToBrl(totalOutCents),
      bg: '#fef2f2',
      border: '#fca5a5',
      text: '#991b1b',
    },
    {
      label: 'SALDO DO DIA',
      value: formatCentsToBrl(balanceCents),
      bg: '#0a0a0a',
      border: '#0a0a0a',
      text: '#ffffff',
      subText: '#d4d4d4',
    },
  ];

  kpis.forEach((kpi, idx) => {
    const x = 64 + idx * (cardW + 16);
    drawRoundedRect(ctx, x, kpiY, cardW, kpiH, 16);
    ctx.fillStyle = kpi.bg;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = kpi.border;
    ctx.stroke();

    ctx.fillStyle = kpi.subText ?? '#525252';
    ctx.font = '700 12px Inter, system-ui, sans-serif';
    ctx.fillText(kpi.label, x + 20, kpiY + 34);

    ctx.fillStyle = kpi.text;
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.fillText(kpi.value, x + 20, kpiY + 76);
  });

  // Movements header
  const listStartY = 308;
  ctx.fillStyle = '#0a0a0a';
  ctx.font = '700 15px Inter, system-ui, sans-serif';
  ctx.fillText(`MOVIMENTAÇÕES DO DIA (${entries.length})`, 64, listStartY);

  if (visibleEntries.length === 0) {
    ctx.fillStyle = '#737373';
    ctx.font = '500 15px Inter, system-ui, sans-serif';
    ctx.fillText('Nenhuma venda ou saída registrada nesta data.', 64, listStartY + 42);
  } else {
    visibleEntries.forEach((entry, idx) => {
      const y = listStartY + 20 + idx * rowHeight;
      drawRoundedRect(ctx, 64, y, width - 128, 42, 10);
      ctx.fillStyle = idx % 2 === 0 ? '#fafafa' : '#ffffff';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#e5e5e5';
      ctx.stroke();

      // Type pill
      const isIn = entry.type === 'entrada';
      drawRoundedRect(ctx, 76, y + 9, 76, 24, 6);
      ctx.fillStyle = isIn ? '#d1fae5' : '#fee2e2';
      ctx.fill();
      ctx.fillStyle = isIn ? '#065f46' : '#991b1b';
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isIn ? 'ENTRADA' : 'SAÍDA', 114, y + 25);
      ctx.textAlign = 'left';

      // Description + category
      const descText = `${entry.category} — ${entry.description}`;
      const truncated = descText.length > 54 ? `${descText.slice(0, 51)}...` : descText;
      ctx.fillStyle = '#171717';
      ctx.font = '600 14px Inter, system-ui, sans-serif';
      ctx.fillText(truncated, 166, y + 26);

      // Amount
      ctx.fillStyle = isIn ? '#065f46' : '#b91c1c';
      ctx.font = '800 15px ui-monospace, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(
        `${isIn ? '+' : '-'}${formatCentsToBrl(entry.amountCents)}`,
        width - 80,
        y + 26,
      );
      ctx.textAlign = 'left';
    });
  }

  return canvas.toDataURL('image/png');
}

export function DailyStatementCard({ companyName, cashFlow }: DailyStatementCardProps) {
  const availableDates = useMemo(() => {
    const set = new Set<string>();
    for (const entry of cashFlow) {
      set.add(toLocalDateKey(entry.createdAt));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [cashFlow]);

  const [selectedDate, setSelectedDate] = useState<string>(
    () => availableDates[0] ?? getTodayDateKey(),
  );
  const [showPreview, setShowPreview] = useState(true);

  const dayEntries = useMemo(
    () => cashFlow.filter((entry) => toLocalDateKey(entry.createdAt) === selectedDate),
    [cashFlow, selectedDate],
  );

  const daySummary = useMemo(() => {
    let totalInCents = 0;
    let totalOutCents = 0;
    for (const entry of dayEntries) {
      if (entry.type === 'entrada') totalInCents += entry.amountCents;
      else totalOutCents += entry.amountCents;
    }
    return {
      totalInCents,
      totalOutCents,
      balanceCents: totalInCents - totalOutCents,
    };
  }, [dayEntries]);

  function handleDownloadPng() {
    const dataUrl = renderDailyReportCanvas({
      companyName,
      dateLabel: formatDateKeyPtBr(selectedDate),
      totalInCents: daySummary.totalInCents,
      totalOutCents: daySummary.totalOutCents,
      balanceCents: daySummary.balanceCents,
      entries: dayEntries,
    });
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `extrato-${selectedDate}.png`;
    link.click();
  }

  const formattedDate = formatDateKeyPtBr(selectedDate);

  return (
    <Card className="border-neutral-300/90 bg-white" aria-label="Extrato diário e imagem resumo">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b-2 border-neutral-100 pb-4">
        <div>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Calendar className="h-5 w-5 text-neutral-700" aria-hidden="true" />
            <span>Ver Extrato por Data</span>
          </CardTitle>
          <p className="text-xs text-neutral-500">
            Consulte todas as vendas e saídas de um dia específico e baixe uma imagem pronta para
            compartilhar.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2">
            <Label htmlFor="daily-statement-date" className="whitespace-nowrap">
              Data:
            </Label>
            <Input
              id="daily-statement-date"
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setShowPreview(true);
              }}
              className="w-44 tabular"
            />
          </div>
          <Button onClick={handleDownloadPng}>
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Baixar Imagem (PNG)</span>
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-5 space-y-4">
        {availableDates.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-neutral-500">Datas com movimento:</span>
            {availableDates.slice(0, 6).map((dateKey) => (
              <button
                key={dateKey}
                type="button"
                onClick={() => {
                  setSelectedDate(dateKey);
                  setShowPreview(true);
                }}
                className={cn(
                  'rounded-lg border-[1.5px] px-2.5 py-1 text-xs font-semibold tabular transition-colors cursor-pointer',
                  selectedDate === dateKey
                    ? 'border-neutral-950 bg-neutral-950 text-white'
                    : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:border-neutral-400',
                )}
              >
                {formatDateKeyPtBr(dateKey)}
              </button>
            ))}
          </div>
        )}

        {/* VISUAL GENERATED REPORT CARD PREVIEW */}
        {showPreview && (
          <div className="rounded-2xl border-2 border-neutral-950 bg-white p-5 shadow-sm space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-neutral-100 pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-neutral-500" aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                    Resumo Diário Gerado
                  </span>
                </div>
                <h4 className="mt-0.5 text-xl font-extrabold tracking-tight text-neutral-950">
                  {companyName}
                </h4>
              </div>
              <div className="rounded-xl border-2 border-neutral-200 bg-neutral-50 px-3.5 py-1.5 font-mono text-sm font-extrabold text-neutral-950 tabular">
                {formattedDate}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 tabular">
              <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/70 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-emerald-800">
                  <span>Recebido</span>
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="mt-1 text-2xl font-extrabold text-emerald-900">
                  {formatCentsToBrl(daySummary.totalInCents)}
                </div>
              </div>

              <div className="rounded-xl border-2 border-red-200 bg-red-50/70 p-3.5">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-red-800">
                  <span>Despesas</span>
                  <TrendingDown className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="mt-1 text-2xl font-extrabold text-red-800">
                  {formatCentsToBrl(daySummary.totalOutCents)}
                </div>
              </div>

              <div className="rounded-xl border-2 border-neutral-950 bg-neutral-950 p-3.5 text-white">
                <span className="block text-xs font-bold uppercase tracking-wide text-neutral-300">
                  Saldo do Dia
                </span>
                <div className="mt-1 text-2xl font-extrabold">
                  {formatCentsToBrl(daySummary.balanceCents)}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Vendas e Saídas em {formattedDate} ({dayEntries.length})
              </div>
              {dayEntries.length === 0 ? (
                <p className="rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50 p-4 text-center text-xs text-neutral-500">
                  Nenhuma movimentação registrada em {formattedDate}.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {dayEntries.map((entry) => (
                    <div
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-neutral-50/60 px-3.5 py-2 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Badge variant={entry.type === 'entrada' ? 'success' : 'danger'}>
                          {entry.type === 'entrada' ? 'Entrada' : 'Saída'}
                        </Badge>
                        <span className="truncate font-semibold text-neutral-900">
                          {entry.category} — {entry.description}
                        </span>
                        <span className="text-xs text-neutral-400 tabular">
                          {formatTimePtBr(entry.createdAt)}
                        </span>
                      </div>
                      <span
                        className={cn(
                          'font-extrabold tabular',
                          entry.type === 'entrada' ? 'text-emerald-800' : 'text-red-700',
                        )}
                      >
                        {entry.type === 'entrada' ? '+' : '-'}
                        {formatCentsToBrl(entry.amountCents)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
