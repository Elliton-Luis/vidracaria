export function formatCentsToBrl(cents: number): string {
  const isNegative = cents < 0;
  const absReais = Math.abs(cents) / 100;
  const formatted = absReais.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return isNegative ? `-R$ ${formatted}` : `R$ ${formatted}`;
}

export function parseBrlInputToCents(raw: string): number {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/^R\$/i, '');
  if (!cleaned) {
    return 0;
  }

  let normalized = cleaned;
  if (normalized.includes(',') && normalized.includes('.')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }

  const parsed = Number(normalized);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return -1;
  }
  return Math.round(parsed * 100);
}

export function formatAreaM2(areaM2: number): string {
  return `${areaM2.toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })} m²`;
}

export function formatDateTimePtBr(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
