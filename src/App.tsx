import { useCallback, useEffect, useMemo, useState } from 'react';
import { AccountModal } from './components/AccountModal';
import { AppHeader, AppTab } from './components/AppHeader';
import { AuthScreen } from './components/AuthScreen';
import { DemoBanner } from './components/DemoBanner';
import { buildSaleItemsFromQuote } from './domain/quoteCalculator';
import {
  CashFlowEntry,
  Catalog,
  FinancialSummary,
  Quote,
  QuoteStatus,
  Sale,
  StockItem,
} from './domain/types';
import { FinancialPage } from './pages/FinancialPage';
import { PosDraft, PosPage } from './pages/PosPage';
import { QuotePage } from './pages/QuotePage';
import { StockPage } from './pages/StockPage';
import {
  AccountSeedMode,
  CompanyAccount,
  loadAccountState,
  resetAccountState,
  saveAccountState,
  UserRoleType,
} from './services/accountStore';
import {
  addCashFlowEntry,
  adjustStock,
  createSale,
  CreateSaleInput,
  createStockItem,
  CreateStockItemInput,
  deleteStockItem,
  getCatalog,
  getFinancialSummary,
  listCashFlow,
  listQuotes,
  listSales,
  listStock,
  renameStockItem,
  resetDemoData,
  saveQuote,
  SaveQuoteInput,
  setActiveAccountContext,
  updateQuoteStatus,
} from './services/api';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('orcamento');
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [sales, setSales] = useState<Sale[]>([]);
  const [stock, setStock] = useState<StockItem[]>([]);
  const [cashFlow, setCashFlow] = useState<CashFlowEntry[]>([]);
  const [summary, setSummary] = useState<FinancialSummary>({
    totalInCents: 0,
    totalOutCents: 0,
    balanceCents: 0,
  });
  const [posDraft, setPosDraft] = useState<PosDraft | null>(null);
  const [isResetting, setIsResetting] = useState(false);

  const [accountState, setAccountState] = useState(() => {
    const loaded = loadAccountState();
    const initialAcc =
      loaded.accounts.find((acc) => acc.id === loaded.activeAccountId) ?? loaded.accounts[0];
    setActiveAccountContext(initialAcc.id, initialAcc.seedMode);
    return loaded;
  });
  const [isAccountModalOpen, setIsAccountModalOpen] = useState(false);
  const [authScreenMode, setAuthScreenMode] = useState<'login' | 'register' | null>(null);

  const activeAccount = useMemo(
    () =>
      accountState.accounts.find((acc) => acc.id === accountState.activeAccountId) ??
      accountState.accounts[0],
    [accountState],
  );

  const loadAllData = useCallback(async () => {
    const [
      loadedCatalog,
      loadedQuotes,
      loadedSales,
      loadedStock,
      loadedCashFlow,
      loadedSummary,
    ] = await Promise.all([
      getCatalog(),
      listQuotes(),
      listSales(),
      listStock(),
      listCashFlow(),
      getFinancialSummary(),
    ]);

    setCatalog(loadedCatalog);
    setQuotes(loadedQuotes);
    setSales(loadedSales);
    setStock(loadedStock);
    setCashFlow(loadedCashFlow);
    setSummary(loadedSummary);
  }, []);

  // Switch isolated tenant storage whenever the active account changes
  useEffect(() => {
    setActiveAccountContext(activeAccount.id, activeAccount.seedMode);
    document.title = `${activeAccount.companyName} — Sistema Comercial`;
    setPosDraft(null);
    void loadAllData();
  }, [activeAccount.id, activeAccount.seedMode, activeAccount.companyName, loadAllData]);

  // Redirect away from Financeiro if switching to Funcionário view
  useEffect(() => {
    if (activeAccount.roleType === 'funcionario' && activeTab === 'financeiro') {
      setActiveTab('orcamento');
    }
  }, [activeAccount.roleType, activeTab]);

  const lowStockCount = useMemo(
    () => stock.filter((item) => item.quantity <= item.minQuantity).length,
    [stock],
  );

  async function handleResetDemo() {
    setIsResetting(true);
    try {
      const freshAccounts = resetAccountState();
      setAccountState(freshAccounts);
      const defaultAcc = freshAccounts.accounts[0];
      setActiveAccountContext(defaultAcc.id, defaultAcc.seedMode);
      await resetDemoData();
      setPosDraft(null);
      await loadAllData();
    } finally {
      setIsResetting(false);
    }
  }

  function handleSwitchAccount(accountId: string) {
    const target = accountState.accounts.find((acc) => acc.id === accountId);
    if (target) {
      setActiveAccountContext(target.id, target.seedMode);
    }
    setAccountState((prev) => {
      const next = { ...prev, activeAccountId: accountId };
      saveAccountState(next);
      return next;
    });
    setAuthScreenMode(null);
  }

  function handleUpdateAccount(updated: CompanyAccount) {
    setAccountState((prev) => {
      const next = {
        ...prev,
        accounts: prev.accounts.map((acc) => (acc.id === updated.id ? updated : acc)),
      };
      saveAccountState(next);
      return next;
    });
  }

  function handleToggleRoleView(roleType: UserRoleType) {
    handleUpdateAccount({
      ...activeAccount,
      roleType,
      userRole: roleType === 'adm' ? 'Administrador' : 'Funcionário',
    });
  }

  function handleRegisterAccount(input: {
    companyName: string;
    subtitle: string;
    userName: string;
    userEmail: string;
    userRole: string;
    roleType: UserRoleType;
    seedMode: AccountSeedMode;
    accentColor: string;
    logoDataUrl?: string;
  }) {
    const newAccount: CompanyAccount = {
      id: `acc-${Date.now()}`,
      companyName: input.companyName,
      subtitle: input.subtitle,
      userName: input.userName,
      userEmail: input.userEmail,
      userRole: input.userRole,
      roleType: input.roleType,
      seedMode: input.seedMode,
      accentColor: input.accentColor,
      logoDataUrl: input.logoDataUrl,
    };
    setActiveAccountContext(newAccount.id, newAccount.seedMode);
    setAccountState((prev) => {
      const next = {
        activeAccountId: newAccount.id,
        accounts: [...prev.accounts, newAccount],
      };
      saveAccountState(next);
      return next;
    });
    setAuthScreenMode(null);
  }

  async function handleSaveQuote(input: SaveQuoteInput): Promise<Quote> {
    const saved = await saveQuote(input);
    setQuotes(await listQuotes());
    return saved;
  }

  async function handleUpdateQuoteStatus(id: string, status: QuoteStatus): Promise<Quote> {
    const updated = await updateQuoteStatus(id, status);
    setQuotes(await listQuotes());
    return updated;
  }

  function handleSendQuoteToPos(quote: Quote) {
    if (!catalog) {
      return;
    }
    const saleItems = buildSaleItemsFromQuote(quote, catalog);
    setPosDraft({
      quoteId: quote.id,
      customerName: quote.customerName,
      items: saleItems,
      discountCents: quote.discountCents,
    });
    setActiveTab('pdv');
  }

  async function handleCreateSale(input: CreateSaleInput) {
    const result = await createSale(input);
    await loadAllData();
    return result;
  }

  async function handleAdjustStock(id: string, delta: number, reason: string) {
    const updated = await adjustStock(id, delta, reason);
    setStock(await listStock());
    return updated;
  }

  async function handleCreateStockItem(input: CreateStockItemInput) {
    const created = await createStockItem(input);
    const [nextStock, nextCatalog] = await Promise.all([listStock(), getCatalog()]);
    setStock(nextStock);
    setCatalog(nextCatalog);
    return created;
  }

  async function handleRenameStockItem(id: string, name: string) {
    const updated = await renameStockItem(id, name);
    const [nextStock, nextCatalog] = await Promise.all([listStock(), getCatalog()]);
    setStock(nextStock);
    setCatalog(nextCatalog);
    return updated;
  }

  async function handleDeleteStockItem(id: string) {
    await deleteStockItem(id);
    const [nextStock, nextCatalog] = await Promise.all([listStock(), getCatalog()]);
    setStock(nextStock);
    setCatalog(nextCatalog);
  }

  async function handleAddCashFlowEntry(input: Omit<CashFlowEntry, 'id' | 'createdAt'>) {
    const entry = await addCashFlowEntry(input);
    const [nextCashFlow, nextSummary] = await Promise.all([
      listCashFlow(),
      getFinancialSummary(),
    ]);
    setCashFlow(nextCashFlow);
    setSummary(nextSummary);
    return entry;
  }

  if (authScreenMode) {
    return (
      <AuthScreen
        accounts={accountState.accounts}
        activeAccountId={activeAccount.id}
        initialMode={authScreenMode}
        onSelectAccount={handleSwitchAccount}
        onRegisterAccount={handleRegisterAccount}
        onCancel={() => setAuthScreenMode(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-neutral-950">
      <DemoBanner isResetting={isResetting} onResetDemo={handleResetDemo} />
      <AppHeader
        activeTab={activeTab}
        lowStockCount={lowStockCount}
        activeAccount={activeAccount}
        onSelectTab={setActiveTab}
        onOpenAccountModal={() => setIsAccountModalOpen(true)}
      />
      <AccountModal
        isOpen={isAccountModalOpen}
        accounts={accountState.accounts}
        activeAccount={activeAccount}
        onClose={() => setIsAccountModalOpen(false)}
        onSwitchAccount={handleSwitchAccount}
        onUpdateAccount={handleUpdateAccount}
        onToggleRoleView={handleToggleRoleView}
        onOpenAuthScreen={(mode) => setAuthScreenMode(mode)}
      />
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {!catalog ? (
          <p className="text-sm text-neutral-500">Carregando sistema...</p>
        ) : (
          <>
            {activeTab === 'orcamento' && (
              <QuotePage
                key={activeAccount.id}
                catalog={catalog}
                quotes={quotes}
                roleType={activeAccount.roleType}
                onSaveQuote={handleSaveQuote}
                onUpdateQuoteStatus={handleUpdateQuoteStatus}
                onSendQuoteToPos={handleSendQuoteToPos}
              />
            )}
            {activeTab === 'pdv' && (
              <PosPage
                key={activeAccount.id}
                catalog={catalog}
                quotes={quotes}
                sales={sales}
                stock={stock}
                initialDraft={posDraft}
                onClearDraft={() => setPosDraft(null)}
                onCreateSale={handleCreateSale}
              />
            )}
            {activeTab === 'estoque' && (
              <StockPage
                key={activeAccount.id}
                stock={stock}
                roleType={activeAccount.roleType}
                onAdjustStock={handleAdjustStock}
                onCreateStockItem={handleCreateStockItem}
                onRenameStockItem={handleRenameStockItem}
                onDeleteStockItem={handleDeleteStockItem}
              />
            )}
            {activeTab === 'financeiro' && activeAccount.roleType === 'adm' && (
              <FinancialPage
                key={activeAccount.id}
                companyName={activeAccount.companyName}
                cashFlow={cashFlow}
                summary={summary}
                onAddEntry={handleAddCashFlowEntry}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}
