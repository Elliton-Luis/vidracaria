import { FileText, Package, ShoppingCart, Wallet } from 'lucide-react';
import { cn } from '../lib/cn';
import { Badge } from './ui/badge';

export type AppTab = 'orcamento' | 'pdv' | 'estoque' | 'financeiro';

interface AppHeaderProps {
  activeTab: AppTab;
  lowStockCount: number;
  onSelectTab: (tab: AppTab) => void;
}

const TABS: { id: AppTab; label: string; icon: typeof FileText }[] = [
  { id: 'orcamento', label: 'Orçamento', icon: FileText },
  { id: 'pdv', label: 'PDV', icon: ShoppingCart },
  { id: 'estoque', label: 'Estoque', icon: Package },
  { id: 'financeiro', label: 'Financeiro', icon: Wallet },
];

export function AppHeader({ activeTab, lowStockCount, onSelectTab }: AppHeaderProps) {
  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:px-6 md:flex-row md:items-center md:justify-between md:py-4">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-8 w-8 items-center justify-center rounded-md bg-neutral-950 text-white font-mono text-sm font-bold"
            aria-hidden="true"
          >
            V
          </div>
          <h1 className="text-lg font-bold tracking-tight text-neutral-950">Vidraçaria</h1>
        </div>

        <nav className="flex flex-wrap gap-1.5" aria-label="Módulos do sistema">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(tab.id)}
                className={cn(
                  'inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950',
                  isActive
                    ? 'bg-neutral-950 text-white shadow-xs'
                    : 'border border-neutral-200 bg-white text-neutral-800 hover:bg-neutral-100',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.id === 'estoque' && lowStockCount > 0 && (
                  <Badge variant="warning" aria-label={`${lowStockCount} itens em alerta`}>
                    {lowStockCount}
                  </Badge>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
