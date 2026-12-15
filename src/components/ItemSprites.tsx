import { useId } from 'react';
import { AssemblyPreset } from '../domain/types';

export interface GlassVisual {
  fillStart: string;
  fillEnd: string;
  edgeColor: string;
  sheenColor: string;
  sheenOpacity: number;
  swatchBg: string;
  isMirror?: boolean;
  isLaminated?: boolean;
}

export function getGlassVisual(glassIdOrName?: string): GlassVisual {
  const key = (glassIdOrName ?? '').toLowerCase();

  if (key.includes('fume') || key.includes('fumê')) {
    return {
      fillStart: '#8d96a3',
      fillEnd: '#5b6472',
      edgeColor: '#374151',
      sheenColor: '#ffffff',
      sheenOpacity: 0.28,
      swatchBg: 'linear-gradient(135deg, #8d96a3 0%, #4b5563 100%)',
    };
  }

  if (key.includes('verde')) {
    return {
      fillStart: '#d2f0e4',
      fillEnd: '#9fd7c1',
      edgeColor: '#3d7a64',
      sheenColor: '#ffffff',
      sheenOpacity: 0.55,
      swatchBg: 'linear-gradient(135deg, #d2f0e4 0%, #86ccb1 100%)',
    };
  }

  if (key.includes('espelho') || key.includes('prata')) {
    return {
      fillStart: '#f8fafc',
      fillEnd: '#cbd5e1',
      edgeColor: '#64748b',
      sheenColor: '#ffffff',
      sheenOpacity: 0.85,
      swatchBg: 'linear-gradient(135deg, #ffffff 0%, #cbd5e1 55%, #94a3b8 100%)',
      isMirror: true,
    };
  }

  if (key.includes('laminado') || key.includes('lam')) {
    return {
      fillStart: '#e4f3fc',
      fillEnd: '#bfe0f5',
      edgeColor: '#3b7ea1',
      sheenColor: '#ffffff',
      sheenOpacity: 0.65,
      swatchBg: 'linear-gradient(135deg, #e4f3fc 0%, #a5d4f0 100%)',
      isLaminated: true,
    };
  }

  if (key.includes('comum')) {
    return {
      fillStart: '#f2f8fc',
      fillEnd: '#e1eff7',
      edgeColor: '#7ca2b8',
      sheenColor: '#ffffff',
      sheenOpacity: 0.5,
      swatchBg: 'linear-gradient(135deg, #f2f8fc 0%, #d8eaf5 100%)',
    };
  }

  // Temperado Incolor (default)
  return {
    fillStart: '#ebf6fc',
    fillEnd: '#cde8f6',
    edgeColor: '#568da8',
    sheenColor: '#ffffff',
    sheenOpacity: 0.6,
    swatchBg: 'linear-gradient(135deg, #ebf6fc 0%, #bde0f2 100%)',
  };
}

export interface PresetMeta {
  preset: AssemblyPreset;
  label: string;
  shortLabel: string;
  description: string;
  defaultWidthMm: number;
  defaultHeightMm: number;
  quickSizes: { label: string; widthMm: number; heightMm: number }[];
  recommendedGlassId: string;
  recommendedHardware: { hardwareId: string; quantity: number }[];
}

export const PRESET_META: Record<AssemblyPreset, PresetMeta> = {
  box: {
    preset: 'box',
    label: 'Box de Banheiro',
    shortLabel: 'Box',
    description: '1 folha fixa + 1 de correr com trilho',
    defaultWidthMm: 1200,
    defaultHeightMm: 1900,
    quickSizes: [
      { label: '1,20 × 1,90m', widthMm: 1200, heightMm: 1900 },
      { label: '1,40 × 1,90m', widthMm: 1400, heightMm: 1900 },
      { label: '1,60 × 1,90m', widthMm: 1600, heightMm: 1900 },
    ],
    recommendedGlassId: 'glass-temp-incolor-8',
    recommendedHardware: [
      { hardwareId: 'hw-kit-box', quantity: 1 },
      { hardwareId: 'hw-silicone', quantity: 1 },
    ],
  },
  janela: {
    preset: 'janela',
    label: 'Janela de Correr',
    shortLabel: 'Janela',
    description: '2 folhas com perfil e trinco',
    defaultWidthMm: 1500,
    defaultHeightMm: 1200,
    quickSizes: [
      { label: '1,20 × 1,00m', widthMm: 1200, heightMm: 1000 },
      { label: '1,50 × 1,20m', widthMm: 1500, heightMm: 1200 },
      { label: '2,00 × 1,20m', widthMm: 2000, heightMm: 1200 },
    ],
    recommendedGlassId: 'glass-temp-fume-8',
    recommendedHardware: [
      { hardwareId: 'hw-trinco-janela', quantity: 1 },
      { hardwareId: 'hw-perfil-aluminio', quantity: 4 },
    ],
  },
  porta: {
    preset: 'porta',
    label: 'Porta Pivotante',
    shortLabel: 'Porta',
    description: 'Folha única com pivô e puxador',
    defaultWidthMm: 900,
    defaultHeightMm: 2100,
    quickSizes: [
      { label: '0,80 × 2,10m', widthMm: 800, heightMm: 2100 },
      { label: '0,90 × 2,10m', widthMm: 900, heightMm: 2100 },
      { label: '1,00 × 2,10m', widthMm: 1000, heightMm: 2100 },
    ],
    recommendedGlassId: 'glass-temp-verde-10',
    recommendedHardware: [
      { hardwareId: 'hw-kit-porta', quantity: 1 },
      { hardwareId: 'hw-puxador-inox', quantity: 1 },
    ],
  },
  espelho: {
    preset: 'espelho',
    label: 'Espelho Lapidado',
    shortLabel: 'Espelho',
    description: 'Acabamento lapidado com brilho',
    defaultWidthMm: 800,
    defaultHeightMm: 1000,
    quickSizes: [
      { label: '0,60 × 0,80m', widthMm: 600, heightMm: 800 },
      { label: '0,80 × 1,00m', widthMm: 800, heightMm: 1000 },
      { label: '1,20 × 0,80m', widthMm: 1200, heightMm: 800 },
    ],
    recommendedGlassId: 'glass-espelho-prata-4',
    recommendedHardware: [{ hardwareId: 'hw-silicone', quantity: 1 }],
  },
  chapa: {
    preset: 'chapa',
    label: 'Chapa Simples',
    shortLabel: 'Chapa',
    description: 'Corte sob medida sem esquadria',
    defaultWidthMm: 1000,
    defaultHeightMm: 1000,
    quickSizes: [
      { label: '0,80 × 0,80m', widthMm: 800, heightMm: 800 },
      { label: '1,00 × 1,00m', widthMm: 1000, heightMm: 1000 },
      { label: '1,50 × 1,00m', widthMm: 1500, heightMm: 1000 },
    ],
    recommendedGlassId: 'glass-comum-incolor-4',
    recommendedHardware: [],
  },
};

export const PRESET_ORDER: AssemblyPreset[] = ['box', 'janela', 'porta', 'espelho', 'chapa'];

interface AssemblySpriteProps {
  preset: AssemblyPreset;
  glassIdOrName?: string;
  className?: string;
  size?: number;
}

/**
 * Compact architectural SVG sprite for each assembly item.
 */
export function AssemblySprite({
  preset,
  glassIdOrName,
  className,
  size = 48,
}: AssemblySpriteProps) {
  const uid = useId().replace(/:/g, '');
  const visual = getGlassVisual(
    glassIdOrName ?? (preset === 'espelho' ? 'espelho' : 'temperado incolor'),
  );
  const gradId = `sprite-glass-${uid}`;

  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={visual.fillStart} />
          <stop offset="100%" stopColor={visual.fillEnd} />
        </linearGradient>
      </defs>

      {preset === 'box' && (
        <>
          {/* Upper track bar */}
          <rect x="8" y="9" width="48" height="4.5" rx="1.5" fill="#171717" />
          {/* Rollers */}
          <circle cx="38" cy="11.2" r="2.2" fill="#e5e5e5" stroke="#171717" strokeWidth="1.2" />
          <circle cx="50" cy="11.2" r="2.2" fill="#e5e5e5" stroke="#171717" strokeWidth="1.2" />
          {/* Fixed glass left */}
          <rect
            x="10"
            y="14"
            width="23"
            height="41"
            rx="1"
            fill={`url(#${gradId})`}
            stroke="#171717"
            strokeWidth="1.8"
          />
          {/* Sliding glass right */}
          <rect
            x="31"
            y="14"
            width="23"
            height="41"
            rx="1"
            fill={`url(#${gradId})`}
            fillOpacity="0.92"
            stroke="#171717"
            strokeWidth="1.8"
          />
          {/* Glass sheen */}
          <path
            d="M14 23L22 15M14 31L27 18M35 25L45 15"
            stroke={visual.sheenColor}
            strokeOpacity={visual.sheenOpacity}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Handle */}
          <rect x="35" y="30" width="2.6" height="10" rx="1.3" fill="#171717" />
          {/* Sliding arrow */}
          <path
            d="M41 44H49M49 44L46.5 41.5M49 44L46.5 46.5"
            stroke="#171717"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Bottom guide */}
          <rect x="8" y="54" width="48" height="3" rx="1.2" fill="#404040" />
        </>
      )}

      {preset === 'janela' && (
        <>
          {/* Outer frame */}
          <rect
            x="7"
            y="13"
            width="50"
            height="38"
            rx="3"
            fill="#262626"
            stroke="#171717"
            strokeWidth="1.6"
          />
          {/* Left leaf */}
          <rect
            x="10"
            y="16"
            width="22.5"
            height="32"
            rx="1"
            fill={`url(#${gradId})`}
            stroke="#171717"
            strokeWidth="1.6"
          />
          {/* Right leaf */}
          <rect
            x="31.5"
            y="16"
            width="22.5"
            height="32"
            rx="1"
            fill={`url(#${gradId})`}
            stroke="#171717"
            strokeWidth="1.6"
          />
          {/* Reflections */}
          <path
            d="M14 25L22 17M14 33L27 20M36 26L45 17"
            stroke={visual.sheenColor}
            strokeOpacity={visual.sheenOpacity}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          {/* Center interlock */}
          <rect x="30.8" y="16" width="2.4" height="32" fill="#171717" />
          {/* Latch */}
          <rect x="48.5" y="29" width="3" height="6.5" rx="1" fill="#171717" />
          {/* Direction arrow */}
          <path
            d="M37 40H45M37 40L39.5 37.5M37 40L39.5 42.5"
            stroke="#171717"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {preset === 'porta' && (
        <>
          {/* Floor line */}
          <line x1="12" y1="56" x2="52" y2="56" stroke="#a3a3a3" strokeWidth="2" strokeLinecap="round" />
          {/* Door slab */}
          <rect
            x="18"
            y="8"
            width="28"
            height="47"
            rx="1.5"
            fill={`url(#${gradId})`}
            stroke="#171717"
            strokeWidth="2"
          />
          {/* Reflections */}
          <path
            d="M22 20L32 10M22 29L39 12"
            stroke={visual.sheenColor}
            strokeOpacity={visual.sheenOpacity}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Top & bottom pivot fittings */}
          <rect x="18" y="8" width="9" height="4" rx="1" fill="#171717" />
          <rect x="18" y="51" width="9" height="4" rx="1" fill="#171717" />
          {/* Tubular inox handle */}
          <rect x="39.5" y="24" width="2.8" height="16" rx="1.4" fill="#171717" />
          {/* Lock detail */}
          <rect x="42" y="34" width="3.5" height="5" rx="1" fill="#404040" />
        </>
      )}

      {preset === 'espelho' && (
        <>
          {/* Soft wall shadow */}
          <rect x="16" y="11" width="35" height="45" rx="4" fill="#0a0a0a" fillOpacity="0.1" />
          {/* Outer mirror body */}
          <rect
            x="14"
            y="9"
            width="35"
            height="45"
            rx="4"
            fill={`url(#${gradId})`}
            stroke="#171717"
            strokeWidth="2"
          />
          {/* Inner bevel line */}
          <rect
            x="17.5"
            y="12.5"
            width="28"
            height="38"
            rx="2"
            stroke="#ffffff"
            strokeOpacity="0.9"
            strokeWidth="1.4"
          />
          {/* Mirror diagonal gloss */}
          <path
            d="M19 25L33 11M19 36L42 13M27 49L45 31"
            stroke="#ffffff"
            strokeOpacity="0.92"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </>
      )}

      {preset === 'chapa' && (
        <>
          {/* 3D thickness edge */}
          <path
            d="M14 14H50V50L46 53H11V17L14 14Z"
            fill={visual.edgeColor}
            fillOpacity="0.35"
          />
          {/* Main glass sheet */}
          <rect
            x="11"
            y="14"
            width="38"
            height="38"
            rx="1.5"
            fill={`url(#${gradId})`}
            stroke="#171717"
            strokeWidth="2"
          />
          {/* Glass thickness highlight */}
          <path d="M49 14L52 11V49L49 52" stroke="#171717" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M11 14L14 11H52" stroke="#171717" strokeWidth="1.5" strokeLinejoin="round" />
          {/* Diagonal reflections */}
          <path
            d="M16 27L28 15M16 36L36 16"
            stroke={visual.sheenColor}
            strokeOpacity={visual.sheenOpacity}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

interface HardwareSpriteProps {
  hardwareId: string;
  size?: number;
  className?: string;
}

/**
 * Clean custom SVG sprite for each hardware & accessory item.
 */
export function HardwareSprite({ hardwareId, size = 32, className }: HardwareSpriteProps) {
  const key = hardwareId.toLowerCase();

  return (
    <svg
      viewBox="0 0 36 36"
      width={size}
      height={size}
      className={className}
      fill="none"
      aria-hidden="true"
    >
      {key.includes('box') ? (
        <>
          {/* Overhead rail + 2 rollers */}
          <rect x="4" y="10" width="28" height="4.5" rx="1.5" fill="#171717" />
          <circle cx="12" cy="18" r="4" fill="#e5e5e5" stroke="#171717" strokeWidth="2" />
          <circle cx="12" cy="18" r="1.2" fill="#171717" />
          <circle cx="24" cy="18" r="4" fill="#e5e5e5" stroke="#171717" strokeWidth="2" />
          <circle cx="24" cy="18" r="1.2" fill="#171717" />
          <path d="M12 22V26M24 22V26" stroke="#171717" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : key.includes('porta') ? (
        <>
          {/* Pivot hinge kit */}
          <rect x="6" y="7" width="16" height="7" rx="2" fill="#e5e5e5" stroke="#171717" strokeWidth="2" />
          <circle cx="11" cy="10.5" r="1.4" fill="#171717" />
          <circle cx="17" cy="10.5" r="1.4" fill="#171717" />
          <rect x="14" y="21" width="16" height="8" rx="2" fill="#171717" />
          <circle cx="19" cy="25" r="1.6" fill="#ffffff" />
          <path d="M25 14V21" stroke="#525252" strokeWidth="2" strokeDasharray="2 2" />
        </>
      ) : key.includes('puxador') ? (
        <>
          {/* Tubular stainless handle */}
          <rect x="15" y="5" width="5.5" height="26" rx="2.75" fill="#e5e5e5" stroke="#171717" strokeWidth="2" />
          <rect x="10" y="9" width="5" height="3.5" rx="1" fill="#171717" />
          <rect x="10" y="23.5" width="5" height="3.5" rx="1" fill="#171717" />
          <line x1="17.8" y1="8" x2="17.8" y2="28" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="round" />
        </>
      ) : key.includes('trinco') ? (
        <>
          {/* Window latch (bate-fecha) */}
          <rect x="10" y="8" width="10" height="20" rx="2.5" fill="#e5e5e5" stroke="#171717" strokeWidth="2" />
          <rect x="20" y="13" width="7" height="10" rx="1.5" fill="#171717" />
          <circle cx="15" cy="14" r="1.5" fill="#171717" />
          <circle cx="15" cy="22" r="1.5" fill="#171717" />
        </>
      ) : key.includes('perfil') ? (
        <>
          {/* U-channel aluminum extrusion */}
          <path
            d="M8 25V11H13V21H23V11H28V25H8Z"
            fill="#e5e5e5"
            stroke="#171717"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <line x1="13" y1="16" x2="23" y2="16" stroke="#737373" strokeWidth="1.5" strokeDasharray="2 2" />
        </>
      ) : key.includes('silicone') ? (
        <>
          {/* Silicone cartridge tube */}
          <path d="M18 5L21 12H15L18 5Z" fill="#e5e5e5" stroke="#171717" strokeWidth="1.8" strokeLinejoin="round" />
          <rect x="13" y="12" width="10" height="19" rx="2" fill="#ffffff" stroke="#171717" strokeWidth="2" />
          <rect x="15" y="16" width="6" height="8" rx="1" fill="#bae6fd" stroke="#0284c7" strokeWidth="1.2" />
        </>
      ) : (
        <>
          <rect x="8" y="8" width="20" height="20" rx="4" fill="#e5e5e5" stroke="#171717" strokeWidth="2" />
          <circle cx="18" cy="18" r="4" fill="#171717" />
        </>
      )}
    </svg>
  );
}
