import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  ChartConfiguration,
  Legend,
  LinearScale,
  Tooltip,
} from 'chart.js';
import { BarChart3 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { formatCentsToBrl } from '../domain/formatters';
import { CashFlowEntry } from '../domain/types';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

interface MonthlyCashFlowChartProps {
  cashFlow: CashFlowEntry[];
}

interface MonthBucket {
  key: string; // YYYY-MM
  label: string; // Dez/26
  gainsCents: number;
  costsCents: number;
}

const MONTH_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function formatMonthKeyLabel(key: string): string {
  const [year, monthStr] = key.split('-');
  const monthIdx = Number(monthStr) - 1;
  const shortMonth = MONTH_SHORT_PT[monthIdx] ?? monthStr;
  return `${shortMonth}/${year.slice(-2)}`;
}

function toMonthKey(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate.slice(0, 7);
  }
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function MonthlyCashFlowChart({ cashFlow }: MonthlyCashFlowChartProps) {
  const [range, setRange] = useState<'6m' | 'all'>('6m');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart<'bar'> | null>(null);

  const buckets = useMemo<MonthBucket[]>(() => {
    const map = new Map<string, MonthBucket>();
    for (const entry of cashFlow) {
      const key = toMonthKey(entry.createdAt);
      const existing = map.get(key) ?? {
        key,
        label: formatMonthKeyLabel(key),
        gainsCents: 0,
        costsCents: 0,
      };
      if (entry.type === 'entrada') {
        existing.gainsCents += entry.amountCents;
      } else {
        existing.costsCents += entry.amountCents;
      }
      map.set(key, existing);
    }

    const sorted = Array.from(map.values()).sort((a, b) => a.key.localeCompare(b.key));
    if (range === '6m' && sorted.length > 6) {
      return sorted.slice(-6);
    }
    return sorted;
  }, [cashFlow, range]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
      chartInstanceRef.current = null;
    }

    if (buckets.length === 0) {
      return;
    }

    const config: ChartConfiguration<'bar'> = {
      type: 'bar',
      data: {
        labels: buckets.map((b) => b.label),
        datasets: [
          {
            label: 'Ganhos (Entradas)',
            data: buckets.map((b) => Number((b.gainsCents / 100).toFixed(2))),
            backgroundColor: '#059669',
            hoverBackgroundColor: '#047857',
            borderColor: '#047857',
            borderWidth: 1.5,
            borderRadius: { topLeft: 8, topRight: 8, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: 'bottom',
            maxBarThickness: 44,
          },
          {
            label: 'Custos (Saídas)',
            data: buckets.map((b) => Number((b.costsCents / 100).toFixed(2))),
            backgroundColor: '#dc2626',
            hoverBackgroundColor: '#b91c1c',
            borderColor: '#b91c1c',
            borderWidth: 1.5,
            borderRadius: { topLeft: 8, topRight: 8, bottomLeft: 0, bottomRight: 0 },
            borderSkipped: 'bottom',
            maxBarThickness: 44,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              pointStyle: 'rectRounded',
              boxWidth: 12,
              boxHeight: 12,
              padding: 16,
              color: '#171717',
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 12,
                weight: 600,
              },
            },
          },
          tooltip: {
            backgroundColor: '#0a0a0a',
            titleColor: '#ffffff',
            bodyColor: '#f5f5f5',
            footerColor: '#a3a3a3',
            borderColor: '#262626',
            borderWidth: 1,
            padding: 12,
            cornerRadius: 12,
            titleFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 13,
              weight: 700,
            },
            bodyFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 12,
              weight: 600,
            },
            footerFont: {
              family: 'Inter, system-ui, sans-serif',
              size: 12,
              weight: 700,
            },
            callbacks: {
              label(ctx) {
                const value = Number(ctx.parsed.y ?? 0);
                return ` ${ctx.dataset.label}: ${formatCentsToBrl(Math.round(value * 100))}`;
              },
              footer(items) {
                const idx = items[0]?.dataIndex;
                if (idx === undefined || !buckets[idx]) return '';
                const netCents = buckets[idx].gainsCents - buckets[idx].costsCents;
                const prefix = netCents >= 0 ? '+' : '';
                return `Saldo do mês: ${prefix}${formatCentsToBrl(netCents)}`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: {
              display: false,
            },
            border: {
              color: '#e5e5e5',
              width: 1.5,
            },
            ticks: {
              color: '#404040',
              font: {
                family: 'Inter, system-ui, sans-serif',
                size: 12,
                weight: 700,
              },
            },
          },
          y: {
            beginAtZero: true,
            border: {
              display: false,
            },
            grid: {
              color: '#f0f0f0',
              lineWidth: 1.5,
            },
            ticks: {
              color: '#737373',
              font: {
                family: 'ui-monospace, SFMono-Regular, monospace',
                size: 11,
                weight: 600,
              },
              callback(value) {
                const num = Number(value);
                if (!Number.isFinite(num)) return String(value);
                if (num >= 1000) {
                  return `R$ ${(num / 1000).toLocaleString('pt-BR', {
                    maximumFractionDigits: 1,
                  })}k`;
                }
                return `R$ ${num.toLocaleString('pt-BR')}`;
              },
            },
          },
        },
      },
    };

    chartInstanceRef.current = new Chart(canvas, config);

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [buckets]);

  return (
    <Card className="border-neutral-300/90 bg-white" aria-label="Gráfico mensal de ganhos e custos">
      <CardHeader className="flex-row flex-wrap items-center justify-between gap-3 border-b-2 border-neutral-100 pb-4">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-neutral-800" aria-hidden="true" />
          <CardTitle className="text-lg">Ganhos vs. Custos por Mês</CardTitle>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant={range === '6m' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRange('6m')}
          >
            Últimos 6 meses
          </Button>
          <Button
            variant={range === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setRange('all')}
          >
            Todos
          </Button>
        </div>
      </CardHeader>

      <CardContent className="pt-5">
        {buckets.length === 0 ? (
          <div className="rounded-xl border-2 border-dashed border-neutral-200 bg-neutral-50/70 p-10 text-center text-sm text-neutral-500">
            Nenhum lançamento financeiro ainda. Registre vendas ou despesas para visualizar o
            gráfico mensal.
          </div>
        ) : (
          <div className="relative h-72 w-full sm:h-80">
            <canvas ref={canvasRef} />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
