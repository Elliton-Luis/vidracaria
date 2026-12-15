import { RotateCcw } from 'lucide-react';
import { Button } from './ui/button';

interface DemoBannerProps {
  isResetting: boolean;
  onResetDemo: () => void;
}

export function DemoBanner({ isResetting, onResetDemo }: DemoBannerProps) {
  return (
    <div
      className="border-b border-neutral-200 bg-neutral-100 text-xs sm:text-sm text-neutral-700"
      role="region"
      aria-label="Aviso de demonstração"
    >
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-1.5 sm:px-6">
        <span>Modo Demonstração — dados fictícios salvos localmente</span>
        <Button
          variant="outline"
          size="sm"
          onClick={onResetDemo}
          disabled={isResetting}
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isResetting ? 'Restaurando...' : 'Restaurar Demo'}</span>
        </Button>
      </div>
    </div>
  );
}
