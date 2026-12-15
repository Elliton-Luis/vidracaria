export interface CompanyAccount {
  id: string;
  companyName: string;
  subtitle: string;
  userName: string;
  userRole: string;
  logoDataUrl?: string;
  accentColor: string;
}

interface AccountStorageState {
  activeAccountId: string;
  accounts: CompanyAccount[];
}

const STORAGE_KEY = 'vidracaria:accounts:v1';

export const DEFAULT_ACCOUNTS: CompanyAccount[] = [
  {
    id: 'acc-default',
    companyName: 'Nome da Empresa',
    subtitle: 'Sistema Comercial & Orçamentos',
    userName: 'Administrador',
    userRole: 'Proprietário',
    accentColor: '#0a0a0a',
  },
  {
    id: 'acc-cristal',
    companyName: 'Cristal Prime Vidros',
    subtitle: 'Vidros Temperados & Esquadrias',
    userName: 'Mariana Silva',
    userRole: 'Gerente Comercial',
    accentColor: '#0f4c81',
  },
  {
    id: 'acc-horizonte',
    companyName: 'Vidraçaria Horizonte',
    subtitle: 'Box, Espelhos e Projetos Sob Medida',
    userName: 'Carlos Eduardo',
    userRole: 'Vendedor Balcão',
    accentColor: '#065f46',
  },
];

export const BRAND_ACCENT_COLORS = [
  { label: 'Preto', value: '#0a0a0a' },
  { label: 'Azul Petróleo', value: '#0f4c81' },
  { label: 'Verde Esmeralda', value: '#065f46' },
  { label: 'Grafite', value: '#334155' },
  { label: 'Terracota', value: '#9a3412' },
];

function createDefaultState(): AccountStorageState {
  return {
    activeAccountId: DEFAULT_ACCOUNTS[0].id,
    accounts: DEFAULT_ACCOUNTS.map((acc) => ({ ...acc })),
  };
}

export function loadAccountState(): AccountStorageState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    const parsed = JSON.parse(raw) as Partial<AccountStorageState>;
    if (!Array.isArray(parsed.accounts) || parsed.accounts.length === 0) {
      return createDefaultState();
    }
    const activeExists = parsed.accounts.some((acc) => acc.id === parsed.activeAccountId);
    return {
      accounts: parsed.accounts,
      activeAccountId: activeExists
        ? (parsed.activeAccountId as string)
        : parsed.accounts[0].id,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveAccountState(state: AccountStorageState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in demo mode
  }
}

export function resetAccountState(): AccountStorageState {
  const fresh = createDefaultState();
  saveAccountState(fresh);
  return fresh;
}
