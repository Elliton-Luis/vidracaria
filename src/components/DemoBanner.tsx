interface DemoBannerProps {
  isResetting: boolean;
  onResetDemo: () => void;
}

export function DemoBanner({ isResetting, onResetDemo }: DemoBannerProps) {
  return (
    <div className="demo-banner" role="region" aria-label="Aviso de demonstração">
      <div className="demo-banner-inner">
        <span>Modo Demonstração — dados fictícios salvos localmente</span>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={onResetDemo}
          disabled={isResetting}
        >
          {isResetting ? 'Restaurando...' : 'Restaurar Demo'}
        </button>
      </div>
    </div>
  );
}
