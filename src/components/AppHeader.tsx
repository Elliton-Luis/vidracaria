import { ChevronDown, FileText, Package, ShoppingCart, Wallet } from 'lucide-react';
import { cn } from '../lib/cn';
import { CompanyAccount } from '../services/accountStore';
import { AccountBrandMark } from './AccountModal';
import { Badge } from './ui/badge';

export type AppTab = 'orcamento' | 'pdv' | 'estoque' | 'financeiro';

interface AppHeaderProps {
  activeTab: AppTab;
  lowStockCount: number;
  activeAccount: CompanyAccount;
  onSelectTab: (tab: AppTab) => void;
  onOpenAccountModal: () => void;
}

const TABS: { id: AppTab; label: string; icon: typeof FileText }[] = [
  { id: 'orcamento', label: 'Orçamento', icon: FileText },
  { id: 'pdv', label: 'PDV', icon: ShoppingCart },
  { id: 'estoque', label: 'Estoque', icon: Package },
  { id: 'financeiro', label: 'Financeiro', icon: Wallet },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'U';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppHeader({
  activeTab,
  lowStockCount,
  activeAccount,
  onSelectTab,
  onOpenAccountModal,
}: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-neutral-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:py-3.5">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onOpenAccountModal}
            title="Clique para editar nome, logo ou trocar de conta"
            className="group flex items-center gap-3 rounded-xl px-1.5 py-1 -mx-1.5 text-left transition-colors hover:bg-neutral-100/80 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
          >
            <AccountBrandMark account={activeAccount} size="md" />
            <div className="leading-tight min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-neutral-950 sm:text-xl">
                {activeAccount.companyName}
              </h1>
              <p className="truncate text-xs font-medium text-neutral-500">
                {activeAccount.subtitle}
              </p>
            </div>
          </button>

          {/* Compact Account Button on mobile/tablet */}
          <button
            type="button"
            onClick={onOpenAccountModal}
            className="lg:hidden inline-flex items-center gap-2 rounded-xl border-2 border-neutral-200 bg-white px-2.5 py-1.5 text-xs font-bold text-neutral-800 hover:border-neutral-400 cursor-pointer"
            aria-label="Abrir configurações de conta e empresa"
          >
            <span
              className="flex h-6 w-6 items-center justify-center rounded-lg text-[10px] font-extrabold text-white"
              style={{ backgroundColor: activeAccount.accentColor }}
            >
              {getInitials(activeAccount.userName)}
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <nav
            className="flex flex-wrap gap-1 rounded-2xl border-2 border-neutral-200/90 bg-neutral-100/75 p-1"
            aria-label="Módulos do sistema"
          >
            {TABS.filter((tab) => !(activeAccount.roleType === 'funcionario' && tab.id === 'financeiro')).map((tab) => {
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

          {/* Account Switcher Pill on Desktop */}
          <button
            type="button"
            onClick={onOpenAccountModal}
            className="hidden lg:inline-flex items-center gap-2.5 rounded-2xl border-2 border-neutral-200 bg-white px-3 py-1.5 text-left transition-all hover:border-neutral-900 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
            aria-label="Trocar de conta ou editar empresa"
          >
            <span
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[11px] font-extrabold text-white"
              style={{ backgroundColor: activeAccount.accentColor }}
            >
              {getInitials(activeAccount.userName)}
            </span>
            <div className="leading-tight">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-bold text-neutral-950">{activeAccount.userName}</span>
                <span
                  className={cn(
                    'rounded px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wide',
                    activeAccount.roleType === 'adm'
                      ? 'bg-neutral-950 text-white'
                      : 'bg-sky-100 text-sky-800',
                  )}
                >
                  {activeAccount.roleType === 'adm' ? 'ADM' : 'FUNC'}
                </span>
              </div>
              <div className="text-[10px] font-medium text-neutral-500">
                Trocar conta / visão
              </div>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-neutral-500" aria-hidden="true" />
          </button>
        </div>
      </div>
    </header>
  );
}
