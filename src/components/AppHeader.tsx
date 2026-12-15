export type AppTab = 'orcamento' | 'pdv' | 'estoque' | 'financeiro';

interface AppHeaderProps {
  activeTab: AppTab;
  lowStockCount: number;
  onSelectTab: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string }[] = [
  { id: 'orcamento', label: 'Orçamento' },
  { id: 'pdv', label: 'PDV' },
  { id: 'estoque', label: 'Estoque' },
  { id: 'financeiro', label: 'Financeiro' },
];

export function AppHeader({ activeTab, lowStockCount, onSelectTab }: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="app-header-inner">
        <h1 className="brand-title">Vidraçaria</h1>
        <nav className="nav-tabs" aria-label="Módulos do sistema">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                className="nav-tab"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(tab.id)}
              >
                <span>{tab.label}</span>
                {tab.id === 'estoque' && lowStockCount > 0 && (
                  <span className="badge badge-warning" aria-label={`${lowStockCount} itens em alerta`}>
                    {lowStockCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
