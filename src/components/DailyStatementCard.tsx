import {
  BarChart3,
  Calendar,
  Download,
  TrendingDown,
  TrendingUp,
  Wallet,
} from 'lucide-react';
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
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function renderDailyReportCanvas(params: {
  companyName: string;
  dateLabel: string;
  totalInCents: number;
  totalOutCents: number;
  balanceCents: number;
  inCount: number;
  outCount: number;
  entries: CashFlowEntry[];
}): string {
  const {
    companyName,
    dateLabel,
    totalInCents,
    totalOutCents,
    balanceCents,
    inCount,
    outCount,
    entries,
  } = params;

  const width = 980;
  const rowHeight = 52;
  const visibleEntries = entries.slice(0, 14);
  const listHeight = Math.max(1, visibleEntries.length) * rowHeight + 76;
  const chartSectionHeight = 196;
  const height = 370 + chartSectionHeight + listHeight;
  const scale = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  ctx.scale(scale, scale);

  // Page background
  ctx.fillStyle = '#f3f4f6';
  ctx.fillRect(0, 0, width, height);

  // Outer premium card
  const pad = 32;
  drawRoundedRect(ctx, pad, pad, width - pad * 2, height - pad * 2, 26);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#171717';
  ctx.stroke();

  // Dark executive header banner
  drawRoundedRect(ctx, pad + 18, pad + 18, width - (pad + 18) * 2, 92, 18);
  ctx.fillStyle = '#0a0a0a';
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = '800 26px Inter, system-ui, sans-serif';
  ctx.fillText(companyName, 74, 92);

  ctx.fillStyle = '#a3a3a3';
  ctx.font = '600 13px Inter, system-ui, sans-serif';
  ctx.fillText('RELATÓRIO DIÁRIO DE FLUXO DE CAIXA', 74, 118);

  // Date pill inside banner
  drawRoundedRect(ctx, width - 252, 70, 180, 48, 12);
  ctx.fillStyle = '#262626';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#525252';
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 17px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(dateLabel, width - 162, 100);
  ctx.textAlign = 'left';

  // 3 KPI boxes
  const cardW = (width - 128 - 32) / 3;
  const kpiY = 166;
  const kpiH = 112;

  const kpis = [
    {
      label: `RECEBIDO (${inCount} ${inCount === 1 ? 'entrada' : 'entradas'})`,
      value: formatCentsToBrl(totalInCents),
      bg: '#ecfdf5',
      border: '#6ee7b7',
      text: '#065f46',
      labelColor: '#047857',
    },
    {
      label: `DESPESAS (${outCount} ${outCount === 1 ? 'saída' : 'saídas'})`,
      value: formatCentsToBrl(totalOutCents),
      bg: '#fef2f2',
      border: '#fca5a5',
      text: '#991b1b',
      labelColor: '#b91c1c',
    },
    {
      label: 'SALDO DO DIA',
      value: formatCentsToBrl(balanceCents),
      bg: balanceCents >= 0 ? '#0a0a0a' : '#7f1d1d',
      border: balanceCents >= 0 ? '#0a0a0a' : '#991b1b',
      text: '#ffffff',
      labelColor: '#d4d4d4',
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

    ctx.fillStyle = kpi.labelColor;
    ctx.font = '700 11.5px Inter, system-ui, sans-serif';
    ctx.fillText(kpi.label, x + 20, kpiY + 34);

    ctx.fillStyle = kpi.text;
    ctx.font = '800 28px Inter, system-ui, sans-serif';
    ctx.fillText(kpi.value, x + 20, kpiY + 80);
  });

  // VISUAL CHART SECTION
  const chartY = 302;
  drawRoundedRect(ctx, 64, chartY, width - 128, chartSectionHeight - 16, 18);
  ctx.fillStyle = '#fafafa';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#e5e5e5';
  ctx.stroke();

  ctx.fillStyle = '#171717';
  ctx.font = '700 13px Inter, system-ui, sans-serif';
  ctx.fillText('GRÁFICO COMPARATIVO DO DIA', 86, chartY + 30);

  const maxVal = Math.max(1, totalInCents, totalOutCents, Math.abs(balanceCents));
  const barTrackX = 210;
  const barTrackW = width - 410;
  const bars = [
    { label: 'Recebido', value: totalInCents, color: '#059669' },
    { label: 'Despesas', value: totalOutCents, color: '#dc2626' },
    {
      label: 'Saldo',
      value: Math.abs(balanceCents),
      displayValue: balanceCents,
      color: balanceCents >= 0 ? '#171717' : '#991b1b',
    },
  ];

  bars.forEach((bar, idx) => {
    const rowY = chartY + 54 + idx * 38;
    ctx.fillStyle = '#404040';
    ctx.font = '700 13px Inter, system-ui, sans-serif';
    ctx.fillText(bar.label, 86, rowY + 17);

    // Track
    drawRoundedRect(ctx, barTrackX, rowY, barTrackW, 24, 8);
    ctx.fillStyle = '#e5e7eb';
    ctx.fill();

    // Fill bar
    const fillW = bar.value > 0 ? Math.max(14, Math.round((bar.value / maxVal) * barTrackW)) : 0;
    if (fillW > 0) {
      drawRoundedRect(ctx, barTrackX, rowY, fillW, 24, 8);
      ctx.fillStyle = bar.color;
      ctx.fill();
    }

    // Value right
    ctx.fillStyle = '#0a0a0a';
    ctx.font = '800 13.5px ui-monospace, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(formatCentsToBrl(bar.displayValue ?? bar.value), width - 86, rowY + 17);
    ctx.textAlign = 'left';
  });

  // Movements header
  const listStartY = chartY + chartSectionHeight + 12;
  ctx.fillStyle = '#0a0a0a';
  ctx.font = '700 14px Inter, system-ui, sans-serif';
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

      const isIn = entry.type === 'entrada';
      drawRoundedRect(ctx, 76, y + 9, 76, 24, 6);
      ctx.fillStyle = isIn ? '#d1fae5' : '#fee2e2';
      ctx.fill();
      ctx.fillStyle = isIn ? '#065f46' : '#991b1b';
      ctx.font = '700 11px Inter, system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(isIn ? 'ENTRADA' : 'SAÍDA', 114, y + 25);
      ctx.textAlign = 'left';

      const descText = `${entry.category} — ${entry.description}`;
      const truncated = descText.length > 54 ? `${descText.slice(0, 51)}...` : descText;
      ctx.fillStyle = '#171717';
      ctx.font = '600 14px Inter, system-ui, sans-serif';
      ctx.fillText(truncated, 166, y + 26);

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

  const dayEntries = useMemo(
    () => cashFlow.filter((entry) => toLocalDateKey(entry.createdAt) === selectedDate),
    [cashFlow, selectedDate],
  );

  const daySummary = useMemo(() => {
    let totalInCents = 0;
    let totalOutCents = 0;
    let inCount = 0;
    let outCount = 0;
    for (const entry of dayEntries) {
      if (entry.type === 'entrada') {
        totalInCents += entry.amountCents;
        inCount += 1;
      } else {
        totalOutCents += entry.amountCents;
        outCount += 1;
      }
    }
    const totalVolume = totalInCents + totalOutCents;
    return {
      totalInCents,
      totalOutCents,
      balanceCents: totalInCents - totalOutCents,
      inCount,
      outCount,
      inPct: totalVolume > 0 ? Math.round((totalInCents / totalVolume) * 100) : 0,
      outPct: totalVolume > 0 ? Math.round((totalOutCents / totalVolume) * 100) : 0,
    };
  }, [dayEntries]);

  function handleDownloadPng() {
    const dataUrl = renderDailyReportCanvas({
      companyName,
      dateLabel: formatDateKeyPtBr(selectedDate),
      totalInCents: daySummary.totalInCents,
      totalOutCents: daySummary.totalOutCents,
      balanceCents: daySummary.balanceCents,
      inCount: daySummary.inCount,
      outCount: daySummary.outCount,
      entries: dayEntries,
    });
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `relatorio-${selectedDate}.png`;
    link.click();
  }

  const formattedDate = formatDateKeyPtBr(selectedDate);
  const maxBarValue = Math.max(
    1,
    daySummary.totalInCents,
    daySummary.totalOutCents,
    Math.abs(daySummary.balanceCents),
  );
  const inBarPct = Math.round((daySummary.totalInCents / maxBarValue) * 100);
  const outBarPct = Math.round((daySummary.totalOutCents / maxBarValue) * 100);
  const balanceBarPct = Math.round((Math.abs(daySummary.balanceCents) / maxBarValue) * 100);

  return (
    <Card className="border-neutral-300/90 bg-white" aria-label="Relatório diário e imagem resumo">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b-2 border-neutral-100 pb-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-neutral-700" aria-hidden="true" />
          <CardTitle className="text-lg">Relatório Diário por Data</CardTitle>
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
              onChange={(e) => setSelectedDate(e.target.value)}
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
                onClick={() => setSelectedDate(dateKey)}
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

        {/* EXECUTIVE REPORT CARD PREVIEW */}
        <div className="rounded-2xl border-2 border-neutral-950 bg-white overflow-hidden shadow-sm">
          {/* Dark header banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-950 px-5 py-4 text-white">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-neutral-400">
                Fechamento Diário de Caixa
              </span>
              <h4 className="mt-0.5 text-xl font-extrabold tracking-tight">{companyName}</h4>
            </div>
            <div className="rounded-xl border border-neutral-700 bg-neutral-900 px-3.5 py-1.5 font-mono text-sm font-extrabold tabular">
              {formattedDate}
            </div>
          </div>

          <div className="p-5 space-y-5">
            {/* KPI VALUES */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 tabular">
              <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/75 p-4">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-emerald-800">
                  <span>Recebido</span>
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="mt-1.5 text-2xl font-extrabold text-emerald-900">
                  {formatCentsToBrl(daySummary.totalInCents)}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-emerald-700">
                  {daySummary.inCount} {daySummary.inCount === 1 ? 'entrada' : 'entradas'}
                </div>
              </div>

              <div className="rounded-2xl border-2 border-red-200 bg-red-50/75 p-4">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-red-800">
                  <span>Despesas</span>
                  <TrendingDown className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="mt-1.5 text-2xl font-extrabold text-red-800">
                  {formatCentsToBrl(daySummary.totalOutCents)}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-red-700">
                  {daySummary.outCount} {daySummary.outCount === 1 ? 'saída' : 'saídas'}
                </div>
              </div>

              <div
                className={cn(
                  'rounded-2xl border-2 p-4 text-white',
                  daySummary.balanceCents >= 0
                    ? 'border-neutral-950 bg-neutral-950'
                    : 'border-red-900 bg-red-900',
                )}
              >
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-neutral-300">
                  <span>Saldo do Dia</span>
                  <Wallet className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="mt-1.5 text-2xl font-extrabold">
                  {formatCentsToBrl(daySummary.balanceCents)}
                </div>
                <div className="mt-0.5 text-[11px] font-semibold text-neutral-300">
                  {daySummary.balanceCents >= 0 ? 'Resultado positivo' : 'Resultado negativo'}
                </div>
              </div>
            </div>

            {/* VISUAL COMPARISON CHART */}
            <div className="rounded-2xl border-2 border-neutral-200 bg-neutral-50/80 p-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-neutral-700">
                  <BarChart3 className="h-4 w-4 text-neutral-600" aria-hidden="true" />
                  <span>Gráfico Comparativo</span>
                </div>
                {daySummary.totalInCents + daySummary.totalOutCents > 0 && (
                  <div className="flex items-center gap-3 text-xs font-bold tabular">
                    <span className="text-emerald-800">Entradas {daySummary.inPct}%</span>
                    <span className="text-red-700">Saídas {daySummary.outPct}%</span>
                  </div>
                )}
              </div>

              {/* Comparative Horizontal Bars */}
              <div className="space-y-2.5 text-xs tabular">
                <div className="grid grid-cols-12 items-center gap-2">
                  <span className="col-span-3 sm:col-span-2 font-bold text-neutral-700">
                    Recebido
                  </span>
                  <div className="col-span-6 sm:col-span-7 h-5 overflow-hidden rounded-lg bg-neutral-200/80">
                    <div
                      className="h-full rounded-lg bg-emerald-600 transition-all duration-300"
                      style={{ width: `${daySummary.totalInCents > 0 ? Math.max(4, inBarPct) : 0}%` }}
                    />
                  </div>
                  <span className="col-span-3 text-right font-extrabold text-emerald-800">
                    {formatCentsToBrl(daySummary.totalInCents)}
                  </span>
                </div>

                <div className="grid grid-cols-12 items-center gap-2">
                  <span className="col-span-3 sm:col-span-2 font-bold text-neutral-700">
                    Despesas
                  </span>
                  <div className="col-span-6 sm:col-span-7 h-5 overflow-hidden rounded-lg bg-neutral-200/80">
                    <div
                      className="h-full rounded-lg bg-red-600 transition-all duration-300"
                      style={{
                        width: `${daySummary.totalOutCents > 0 ? Math.max(4, outBarPct) : 0}%`,
                      }}
                    />
                  </div>
                  <span className="col-span-3 text-right font-extrabold text-red-700">
                    {formatCentsToBrl(daySummary.totalOutCents)}
                  </span>
                </div>

                <div className="grid grid-cols-12 items-center gap-2">
                  <span className="col-span-3 sm:col-span-2 font-bold text-neutral-700">Saldo</span>
                  <div className="col-span-6 sm:col-span-7 h-5 overflow-hidden rounded-lg bg-neutral-200/80">
                    <div
                      className={cn(
                        'h-full rounded-lg transition-all duration-300',
                        daySummary.balanceCents >= 0 ? 'bg-neutral-900' : 'bg-red-800',
                      )}
                      style={{
                        width: `${
                          daySummary.balanceCents !== 0 ? Math.max(4, balanceBarPct) : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="col-span-3 text-right font-extrabold text-neutral-950">
                    {formatCentsToBrl(daySummary.balanceCents)}
                  </span>
                </div>
              </div>

              {/* Distribution Proportion Bar */}
              {daySummary.totalInCents + daySummary.totalOutCents > 0 && (
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-neutral-200">
                  <div
                    className="bg-emerald-600 transition-all duration-300"
                    style={{ width: `${daySummary.inPct}%` }}
                  />
                  <div
                    className="bg-red-500 transition-all duration-300"
                    style={{ width: `${daySummary.outPct}%` }}
                  />
                </div>
              )}
            </div>

            {/* MOVEMENTS LIST */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-neutral-600">
                Movimentações em {formattedDate} ({dayEntries.length})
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
        </div>
      </CardContent>
    </Card>
  );
}
