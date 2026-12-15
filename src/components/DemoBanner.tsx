import { RotateCcw } from 'lucide-react';
import { Button } from './ui/button';

interface DemoBannerProps {
  isResetting: boolean;
  onResetDemo: () => void;
}

export function DemoBanner({ isResetting, onResetDemo }: DemoBannerProps) {
  return (
    <div
      className="border-b border-neutral-200 bg-neutral-100/90 text-xs text-neutral-600"
      role="region"
      aria-label="Aviso de demonstração"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
        <div className="flex items-center gap-2">
          <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
          <span className="font-medium">
            Modo Demonstração — dados fictícios salvos localmente no navegador
          </span>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="h-7 rounded-lg px-2.5 text-xs"
          onClick={onResetDemo}
          disabled={isResetting}
        >
          <RotateCcw className="h-3 w-3" aria-hidden="true" />
          <span>{isResetting ? 'Restaurando...' : 'Restaurar Demo'}</span>
        </Button>
      </div>
    </div>
  );
}
