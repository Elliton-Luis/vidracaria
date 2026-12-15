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
    <header className="sticky top-0 z-30 border-b-2 border-neutral-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3.5 sm:px-6 md:flex-row md:items-center md:justify-between md:py-4">
        <div className="flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-neutral-950 bg-neutral-950 text-white shadow-xs"
            aria-hidden="true"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <rect
                x="3.5"
                y="3.5"
                width="17"
                height="17"
                rx="3.5"
                stroke="currentColor"
                strokeWidth="2.2"
              />
              <line
                x1="12"
                y1="3.5"
                x2="12"
                y2="20.5"
                stroke="currentColor"
                strokeWidth="2"
              />
              <path
                d="M6.5 9L9 6.5M6.5 13L10 9.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                opacity="0.7"
              />
            </svg>
          </div>
          <div className="leading-tight">
            <h1 className="text-lg font-extrabold tracking-tight text-neutral-950 sm:text-xl">
              Nome da Empresa
            </h1>
            <p className="text-xs font-medium text-neutral-500">
              Sistema Comercial &amp; Orçamentos
            </p>
          </div>
        </div>

        <nav
          className="flex flex-wrap gap-1.5 rounded-2xl border-2 border-neutral-200/90 bg-neutral-100/75 p-1"
          aria-label="Módulos do sistema"
        >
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
                  'inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950',
                  isActive
                    ? 'border-2 border-neutral-950 bg-neutral-950 text-white shadow-xs'
                    : 'border-2 border-transparent text-neutral-700 hover:bg-white hover:text-neutral-950',
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
                {tab.id === 'estoque' && lowStockCount > 0 && (
                  <Badge
                    variant="warning"
                    className={cn(
                      'px-1.5 py-0 text-[11px]',
                      isActive && 'border-amber-400/50 bg-amber-400 text-neutral-950',
                    )}
                    aria-label={`${lowStockCount} itens em alerta`}
                  >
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
