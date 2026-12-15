import { useId } from 'react';
import { AssemblyPreset, GlassThicknessMm } from '../domain/types';
import { getGlassVisual, PRESET_META } from './ItemSprites';

interface AssemblyPreviewSvgProps {
  preset: AssemblyPreset;
  widthMm: number;
  heightMm: number;
  glassLabel: string;
  glassId?: string;
  thicknessMm?: GlassThicknessMm;
  selectedHardwareIds?: string[];
  areaM2?: number;
  sheetsPerUnit?: number;
}

export function AssemblyPreviewSvg({
  preset,
  widthMm,
  heightMm,
  glassLabel,
  glassId,
  thicknessMm = 8,
  selectedHardwareIds = [],
  areaM2,
  sheetsPerUnit = 1,
}: AssemblyPreviewSvgProps) {
  const uid = useId().replace(/:/g, '');
  const safeW = Number.isFinite(widthMm) && widthMm > 0 ? widthMm : 1000;
  const safeH = Number.isFinite(heightMm) && heightMm > 0 ? heightMm : 1000;
  const meta = PRESET_META[preset];
  const visual = getGlassVisual(glassId || glassLabel);

  const hasHandle = selectedHardwareIds.some((id) => id.includes('puxador'));
  const hasLatch = selectedHardwareIds.some((id) => id.includes('trinco'));
  const hasProfile = selectedHardwareIds.some((id) => id.includes('perfil'));
  const hasBoxKit = selectedHardwareIds.some((id) => id.includes('box'));
  const hasDoorKit = selectedHardwareIds.some((id) => id.includes('porta'));

  // Compute proportional architectural box inside 340x230 viewport
  const svgW = 340;
  const svgH = 230;
  const maxBoxW = 200;
  const maxBoxH = 148;
  const scale = Math.min(maxBoxW / safeW, maxBoxH / safeH);
  const rectW = Math.max(42, Math.round(safeW * scale));
  const rectH = Math.max(42, Math.round(safeH * scale));
  const x = Math.round((svgW - rectW) / 2) + 18;
  const y = Math.round((svgH - rectH) / 2) - 8;

  const gradId = `preview-glass-${uid}`;
  const gridId = `preview-grid-${uid}`;
  const clipId = `preview-clip-${uid}`;

  const computedArea = areaM2 ?? (safeW * safeH) / 1_000_000;
  const widthM = (safeW / 1000).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const heightM = (safeH / 1000).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div className="flex flex-col gap-3 rounded-2xl border-2 border-neutral-900 bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-3.5 w-3.5 rounded-full border border-neutral-400"
            style={{ background: visual.swatchBg }}
            aria-hidden="true"
          />
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-900">
            {meta.label}
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs font-semibold tabular">
          <span className="rounded-lg border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-neutral-800">
            {thicknessMm}mm
          </span>
          <span className="rounded-lg border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-neutral-800">
            {computedArea.toLocaleString('pt-BR', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}{' '}
            m²
          </span>
          {sheetsPerUnit > 1 && (
            <span className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-amber-900">
              {sheetsPerUnit} chapas
            </span>
          )}
        </div>
      </div>

      <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-neutral-200 bg-[#fafbfc]">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="h-auto w-full max-w-[340px]"
          role="img"
          aria-label={`Prévia técnica ${meta.label} ${safeW} por ${safeH} milímetros`}
        >
          <defs>
            <pattern id={gridId} width="16" height="16" patternUnits="userSpaceOnUse">
              <path
                d="M 16 0 L 0 0 0 16"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="0.7"
              />
            </pattern>
            <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={visual.fillStart} />
              <stop offset="100%" stopColor={visual.fillEnd} />
            </linearGradient>
            <clipPath id={clipId}>
              <rect x={x} y={y} width={rectW} height={rectH} rx={preset === 'espelho' ? 4 : 1.5} />
            </clipPath>
          </defs>

          {/* Blueprint grid background */}
          <rect width={svgW} height={svgH} fill={`url(#${gridId})`} />

          {/* Soft ambient shadow behind assembly */}
          <rect
            x={x + 4}
            y={y + 5}
            width={rectW}
            height={rectH}
            rx={preset === 'espelho' ? 4 : 2}
            fill="#0a0a0a"
            fillOpacity="0.08"
          />

          {/* Base glass slab */}
          <rect
            x={x}
            y={y}
            width={rectW}
            height={rectH}
            rx={preset === 'espelho' ? 4 : 1.5}
            fill={`url(#${gradId})`}
            stroke="#0a0a0a"
            strokeWidth={hasProfile || preset === 'janela' ? 3 : 2.2}
          />

          {/* Laminated subtle double edge */}
          {visual.isLaminated && (
            <rect
              x={x + 3}
              y={y + 3}
              width={Math.max(4, rectW - 6)}
              height={Math.max(4, rectH - 6)}
              fill="none"
              stroke={visual.edgeColor}
              strokeOpacity="0.45"
              strokeDasharray="4 3"
              strokeWidth="1"
            />
          )}

          {/* Diagonal specular glass reflections */}
          <g clipPath={`url(#${clipId})`}>
            <line
              x1={x + rectW * 0.12}
              y1={y + rectH * 0.42}
              x2={x + rectW * 0.48}
              y2={y + rectH * 0.06}
              stroke={visual.sheenColor}
              strokeOpacity={visual.sheenOpacity}
              strokeWidth={preset === 'espelho' ? 9 : 6}
              strokeLinecap="round"
            />
            <line
              x1={x + rectW * 0.16}
              y1={y + rectH * 0.56}
              x2={x + rectW * 0.62}
              y2={y + rectH * 0.1}
              stroke={visual.sheenColor}
              strokeOpacity={visual.sheenOpacity * 0.7}
              strokeWidth={preset === 'espelho' ? 5 : 3}
              strokeLinecap="round"
            />
          </g>

          {/* PRESET: BOX DE BANHEIRO */}
          {preset === 'box' && (
            <>
              {/* Upper aluminum track */}
              <rect
                x={x - 3}
                y={y - 6}
                width={rectW + 6}
                height={7}
                rx="2"
                fill={hasBoxKit ? '#0a0a0a' : '#262626'}
              />
              {/* Rollers */}
              <circle
                cx={x + rectW * 0.62}
                cy={y - 2.5}
                r="2.8"
                fill="#f5f5f5"
                stroke="#0a0a0a"
                strokeWidth="1.2"
              />
              <circle
                cx={x + rectW * 0.86}
                cy={y - 2.5}
                r="2.8"
                fill="#f5f5f5"
                stroke="#0a0a0a"
                strokeWidth="1.2"
              />
              {/* Center split (fixed + sliding overlap) */}
              <line
                x1={x + rectW * 0.48}
                y1={y}
                x2={x + rectW * 0.48}
                y2={y + rectH}
                stroke="#0a0a0a"
                strokeWidth="2"
              />
              <line
                x1={x + rectW * 0.52}
                y1={y}
                x2={x + rectW * 0.52}
                y2={y + rectH}
                stroke="#0a0a0a"
                strokeOpacity="0.35"
                strokeWidth="1.2"
              />
              {/* Door pull / handle */}
              <rect
                x={x + rectW * 0.57}
                y={y + rectH * 0.42}
                width="3.2"
                height={Math.min(28, rectH * 0.24)}
                rx="1.6"
                fill="#0a0a0a"
              />
              {/* Sliding arrow */}
              <path
                d={`M ${x + rectW * 0.66} ${y + rectH * 0.72} H ${x + rectW * 0.84} M ${
                  x + rectW * 0.84
                } ${y + rectH * 0.72} L ${x + rectW * 0.79} ${y + rectH * 0.67} M ${
                  x + rectW * 0.84
                } ${y + rectH * 0.72} L ${x + rectW * 0.79} ${y + rectH * 0.77}`}
                stroke="#0a0a0a"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Bottom seal strip */}
              <rect x={x - 2} y={y + rectH - 1} width={rectW + 4} height="4" rx="1.5" fill="#404040" />
            </>
          )}

          {/* PRESET: JANELA DE CORRER */}
          {preset === 'janela' && (
            <>
              {/* Inner aluminum frame */}
              <rect
                x={x + 4}
                y={y + 4}
                width={rectW - 8}
                height={rectH - 8}
                fill="none"
                stroke="#171717"
                strokeWidth="1.5"
              />
              {/* Center interlock */}
              <rect x={x + rectW / 2 - 2} y={y} width="4" height={rectH} fill="#171717" />
              {/* Latch (trinco) */}
              <rect
                x={x + rectW - 11}
                y={y + rectH * 0.44}
                width="4"
                height={Math.min(18, rectH * 0.2)}
                rx="1.2"
                fill={hasLatch ? '#0284c7' : '#171717'}
              />
              {/* Sliding arrow left */}
              <path
                d={`M ${x + rectW * 0.63} ${y + rectH * 0.75} H ${x + rectW * 0.82} M ${
                  x + rectW * 0.63
                } ${y + rectH * 0.75} L ${x + rectW * 0.68} ${y + rectH * 0.7} M ${
                  x + rectW * 0.63
                } ${y + rectH * 0.75} L ${x + rectW * 0.68} ${y + rectH * 0.8}`}
                stroke="#0a0a0a"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* PRESET: PORTA PIVOTANTE */}
          {preset === 'porta' && (
            <>
              {/* Floor line */}
              <line
                x1={x - 14}
                y1={y + rectH + 2}
                x2={x + rectW + 14}
                y2={y + rectH + 2}
                stroke="#a3a3a3"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              {/* Top & bottom pivot fittings */}
              <rect
                x={x}
                y={y}
                width={Math.min(24, rectW * 0.3)}
                height="7"
                rx="1"
                fill={hasDoorKit ? '#0a0a0a' : '#262626'}
              />
              <rect
                x={x}
                y={y + rectH - 7}
                width={Math.min(24, rectW * 0.3)}
                height="7"
                rx="1"
                fill={hasDoorKit ? '#0a0a0a' : '#262626'}
              />
              {/* Tubular inox handle */}
              <rect
                x={x + rectW - 13}
                y={y + rectH * 0.34}
                width={hasHandle ? 4.5 : 3.5}
                height={Math.min(46, rectH * 0.32)}
                rx="2"
                fill="#0a0a0a"
              />
              {/* Lock plate */}
              <rect
                x={x + rectW - 6}
                y={y + rectH * 0.52}
                width="6"
                height="12"
                rx="1"
                fill="#404040"
              />
            </>
          )}

          {/* PRESET: ESPELHO LAPIDADO */}
          {preset === 'espelho' && (
            <rect
              x={x + 6}
              y={y + 6}
              width={Math.max(10, rectW - 12)}
              height={Math.max(10, rectH - 12)}
              rx="2"
              fill="none"
              stroke="#ffffff"
              strokeOpacity="0.95"
              strokeWidth="1.8"
            />
          )}

          {/* PRESET: CHAPA SIMPLES */}
          {preset === 'chapa' && (
            <>
              {/* Thickness 3D bevel edge */}
              <path
                d={`M ${x + rectW} ${y} L ${x + rectW + Math.min(7, thicknessMm * 0.7)} ${
                  y - Math.min(6, thicknessMm * 0.55)
                } V ${y + rectH - Math.min(6, thicknessMm * 0.55)} L ${x + rectW} ${y + rectH} Z`}
                fill={visual.edgeColor}
                fillOpacity="0.45"
                stroke="#0a0a0a"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <path
                d={`M ${x} ${y} L ${x + Math.min(7, thicknessMm * 0.7)} ${
                  y - Math.min(6, thicknessMm * 0.55)
                } H ${x + rectW + Math.min(7, thicknessMm * 0.7)} L ${x + rectW} ${y} Z`}
                fill={visual.fillStart}
                stroke="#0a0a0a"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Multi-sheet dashed seam indicator when piece exceeds 1 sheet (6m² / 3x2m) */}
          {sheetsPerUnit > 1 && (
            <line
              x1={safeW >= safeH ? x + rectW / 2 : x}
              y1={safeW >= safeH ? y : y + rectH / 2}
              x2={safeW >= safeH ? x + rectW / 2 : x + rectW}
              y2={safeW >= safeH ? y + rectH : y + rectH / 2}
              stroke="#b45309"
              strokeWidth="1.8"
              strokeDasharray="5 4"
            />
          )}

          {/* Architectural Width Dimension Line (Bottom) */}
          <g stroke="#525252" strokeWidth="1.1">
            <line x1={x} y1={y + rectH + 14} x2={x + rectW} y2={y + rectH + 14} />
            <line x1={x} y1={y + rectH + 10} x2={x} y2={y + rectH + 18} />
            <line x1={x + rectW} y1={y + rectH + 10} x2={x + rectW} y2={y + rectH + 18} />
          </g>
          <text
            x={x + rectW / 2}
            y={y + rectH + 29}
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            fill="#0a0a0a"
          >
            {safeW} mm ({widthM}m)
          </text>

          {/* Architectural Height Dimension Line (Left) */}
          <g stroke="#525252" strokeWidth="1.1">
            <line x1={x - 14} y1={y} x2={x - 14} y2={y + rectH} />
            <line x1={x - 18} y1={y} x2={x - 10} y2={y} />
            <line x1={x - 18} y1={y + rectH} x2={x - 10} y2={y + rectH} />
          </g>
          <text
            x={x - 20}
            y={y + rectH / 2 - 5}
            textAnchor="end"
            dominantBaseline="middle"
            fontSize="11.5"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            fill="#0a0a0a"
          >
            {safeH} mm
          </text>
          <text
            x={x - 20}
            y={y + rectH / 2 + 9}
            textAnchor="end"
            dominantBaseline="middle"
            fontSize="10"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            fill="#737373"
          >
            ({heightM}m)
          </text>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-600">
        <span className="font-semibold text-neutral-900">{glassLabel}</span>
        <span className="text-neutral-500">{meta.description}</span>
      </div>
    </div>
  );
}
