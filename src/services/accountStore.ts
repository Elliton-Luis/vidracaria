export type UserRoleType = 'adm' | 'funcionario';
export type AccountSeedMode = 'default' | 'cristal' | 'horizonte' | 'empty';

export interface CompanyAccount {
  id: string;
  companyName: string;
  subtitle: string;
  userName: string;
  userEmail?: string;
  userRole: string;
  roleType: UserRoleType;
  seedMode: AccountSeedMode;
  logoDataUrl?: string;
  accentColor: string;
}

interface AccountStorageState {
  activeAccountId: string;
  accounts: CompanyAccount[];
}

const STORAGE_KEY = 'vidracaria:accounts:v2';

export const DEFAULT_ACCOUNTS: CompanyAccount[] = [
  {
    id: 'acc-default',
    companyName: 'Nome da Empresa',
    subtitle: 'Sistema Comercial & Orçamentos',
    userName: 'Administrador',
    userEmail: 'adm@empresa.com.br',
    userRole: 'Proprietário',
    roleType: 'adm',
    seedMode: 'default',
    accentColor: '#0a0a0a',
  },
  {
    id: 'acc-limpa',
    companyName: 'Conta Limpa (Teste)',
    subtitle: 'Ambiente zerado para testes do cliente',
    userName: 'Cliente Teste',
    userEmail: 'teste@vidracaria.com.br',
    userRole: 'Administrador',
    roleType: 'adm',
    seedMode: 'empty',
    accentColor: '#334155',
  },
  {
    id: 'acc-cristal',
    companyName: 'Cristal Prime Vidros',
    subtitle: 'Grandes Obras & Esquadrias',
    userName: 'Mariana Silva',
    userEmail: 'mariana@cristalprime.com.br',
    userRole: 'Diretora Comercial',
    roleType: 'adm',
    seedMode: 'cristal',
    accentColor: '#0f4c81',
  },
  {
    id: 'acc-horizonte',
    companyName: 'Vidraçaria Horizonte',
    subtitle: 'Atendimento de Balcão & Reposição',
    userName: 'Carlos Eduardo',
    userEmail: 'carlos@horizonte.com.br',
    userRole: 'Vendedor Balcão',
    roleType: 'funcionario',
    seedMode: 'horizonte',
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
