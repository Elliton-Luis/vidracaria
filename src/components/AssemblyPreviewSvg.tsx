import { AssemblyPreset } from '../domain/types';

interface AssemblyPreviewSvgProps {
  preset: AssemblyPreset;
  widthMm: number;
  heightMm: number;
  glassLabel: string;
}

const PRESET_LABELS: Record<AssemblyPreset, string> = {
  chapa: 'Chapa Simples',
  janela: 'Janela de Correr',
  porta: 'Porta Pivotante',
  box: 'Box de Banheiro',
  espelho: 'Espelho Lapidado',
};

export function AssemblyPreviewSvg({
  preset,
  widthMm,
  heightMm,
  glassLabel,
}: AssemblyPreviewSvgProps) {
  const safeW = Number.isFinite(widthMm) && widthMm > 0 ? widthMm : 1000;
  const safeH = Number.isFinite(heightMm) && heightMm > 0 ? heightMm : 1000;

  const maxBoxW = 160;
  const maxBoxH = 120;
  const scale = Math.min(maxBoxW / safeW, maxBoxH / safeH);
  const rectW = Math.max(24, Math.round(safeW * scale));
  const rectH = Math.max(24, Math.round(safeH * scale));
  const x = Math.round((240 - rectW) / 2);
  const y = Math.round((160 - rectH) / 2);

  return (
    <div className="flex flex-col items-center gap-2 rounded-md border border-neutral-900 bg-white p-3">
      <svg
        viewBox="0 0 240 175"
        width="240"
        height="175"
        role="img"
        aria-label={`Prévia ${PRESET_LABELS[preset]} ${safeW} por ${safeH} milímetros`}
      >
        <rect
          x={x}
          y={y}
          width={rectW}
          height={rectH}
          fill="#F5F5F5"
          stroke="#0A0A0A"
          strokeWidth="2"
        />

        {(preset === 'janela' || preset === 'box') && (
          <line
            x1={x + rectW / 2}
            y1={y}
            x2={x + rectW / 2}
            y2={y + rectH}
            stroke="#0A0A0A"
            strokeWidth="1.5"
          />
        )}

        {preset === 'porta' && (
          <circle cx={x + rectW - 10} cy={y + rectH / 2} r="3" fill="#0A0A0A" />
        )}

        {preset === 'espelho' && (
          <>
            <line
              x1={x + 10}
              y1={y + 22}
              x2={x + 24}
              y2={y + 8}
              stroke="#525252"
              strokeWidth="1.5"
            />
            <line
              x1={x + 16}
              y1={y + 28}
              x2={x + 30}
              y2={y + 14}
              stroke="#525252"
              strokeWidth="1.5"
            />
          </>
        )}

        <text
          x={120}
          y={y + rectH + 16}
          textAnchor="middle"
          fontSize="11"
          fontFamily="ui-monospace, monospace"
          fill="#0A0A0A"
        >
          {safeW} mm
        </text>
        <text
          x={x - 6}
          y={y + rectH / 2}
          textAnchor="end"
          dominantBaseline="middle"
          fontSize="11"
          fontFamily="ui-monospace, monospace"
          fill="#0A0A0A"
        >
          {safeH} mm
        </text>
      </svg>
      <div className="text-center text-xs text-neutral-600">
        <strong className="text-neutral-900">{PRESET_LABELS[preset]}</strong> — {glassLabel}
      </div>
    </div>
  );
}
