import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  User,
  UserPlus,
} from 'lucide-react';
import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import {
  AccountSeedMode,
  BRAND_ACCENT_COLORS,
  CompanyAccount,
  UserRoleType,
} from '../services/accountStore';
import { AccountBrandMark } from './AccountModal';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input, Label } from './ui/input';

interface AuthScreenProps {
  accounts: CompanyAccount[];
  activeAccountId: string;
  initialMode?: 'login' | 'register';
  onSelectAccount: (accountId: string) => void;
  onRegisterAccount: (input: {
    companyName: string;
    subtitle: string;
    userName: string;
    userEmail: string;
    userRole: string;
    roleType: UserRoleType;
    seedMode: AccountSeedMode;
    accentColor: string;
    logoDataUrl?: string;
  }) => void;
  onCancel: () => void;
}

const SEED_BADGE: Record<AccountSeedMode, string> = {
  empty: 'Conta Limpa (0 dados)',
  default: 'Exemplo Padrão',
  cristal: 'Obras Grandes',
  horizonte: 'Balcão & Reposição',
};

export function AuthScreen({
  accounts,
  activeAccountId,
  initialMode = 'login',
  onSelectAccount,
  onRegisterAccount,
  onCancel,
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);

  const [companyName, setCompanyName] = useState('');
  const [subtitle, setSubtitle] = useState('Sistema Comercial & Orçamentos');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [roleType, setRoleType] = useState<UserRoleType>('adm');
  const [seedMode, setSeedMode] = useState<AccountSeedMode>('empty');
  const [accentColor, setAccentColor] = useState(BRAND_ACCENT_COLORS[0].value);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function handleLogoUpload(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Envie uma imagem válida (PNG, JPG, SVG ou WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('A imagem deve ter no máximo 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    event.target.value = '';
  }

  function handleSubmitRegister(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (!companyName.trim()) {
      setError('Informe o nome da empresa.');
      return;
    }
    if (!userName.trim()) {
      setError('Informe o seu nome.');
      return;
    }
    onRegisterAccount({
      companyName: companyName.trim(),
      subtitle: subtitle.trim() || 'Sistema Comercial & Orçamentos',
      userName: userName.trim(),
      userEmail: userEmail.trim() || 'contato@empresa.com.br',
      userRole: roleType === 'adm' ? 'Administrador' : 'Funcionário',
      roleType,
      seedMode,
      accentColor,
      logoDataUrl,
    });
  }

  const previewAccount: CompanyAccount = {
    id: 'preview',
    companyName: companyName.trim() || 'Sua Empresa',
    subtitle: subtitle.trim() || 'Sistema Comercial & Orçamentos',
    userName: userName.trim() || 'Usuário',
    userRole: roleType === 'adm' ? 'Administrador' : 'Funcionário',
    roleType,
    seedMode,
    accentColor,
    logoDataUrl,
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] px-4 py-8 sm:px-6 flex flex-col items-center justify-center">
      <div className="w-full max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button variant="outline" size="sm" onClick={onCancel}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Voltar ao Sistema</span>
          </Button>

          <div className="inline-flex rounded-2xl border-2 border-neutral-200 bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer',
                mode === 'login'
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'text-neutral-700 hover:bg-neutral-100',
              )}
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              <span>Entrar em Conta</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={cn(
                'inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer',
                mode === 'register'
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'text-neutral-700 hover:bg-neutral-100',
              )}
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              <span>Cadastrar Nova Conta</span>
            </button>
          </div>
        </div>

        {mode === 'login' ? (
          <Card className="border-neutral-300/90">
            <CardHeader className="border-b-2 border-neutral-100 pb-4">
              <CardTitle className="text-xl">Escolha um Ambiente para Simular</CardTitle>
              <p className="text-sm text-neutral-600">
                Cada conta possui orçamentos, vendas, estoque e caixa totalmente isolados e
                diferentes — incluindo uma <strong>Conta Limpa</strong> zerada para testar do zero.
              </p>
            </CardHeader>
            <CardContent className="pt-5 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {accounts.map((acc) => {
                  const isActive = acc.id === activeAccountId;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => onSelectAccount(acc.id)}
                      className={cn(
                        'flex flex-col justify-between gap-3 rounded-2xl border-2 p-4 text-left transition-all cursor-pointer',
                        isActive
                          ? 'border-neutral-950 bg-neutral-50 shadow-sm'
                          : 'border-neutral-200 bg-white hover:border-neutral-500',
                      )}
                    >
                      <div className="flex items-start gap-3">
                        <AccountBrandMark account={acc} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-base font-extrabold text-neutral-950">
                            {acc.companyName}
                          </div>
                          <div className="truncate text-xs text-neutral-500">{acc.subtitle}</div>
                          <div className="mt-1 text-xs font-semibold text-neutral-700">
                            {acc.userName}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-neutral-100">
                        <div className="flex flex-wrap gap-1.5">
                          <Badge variant={acc.roleType === 'adm' ? 'neutral' : 'info'}>
                            {acc.roleType === 'adm' ? 'Visão ADM' : 'Visão Funcionário'}
                          </Badge>
                          <Badge variant={acc.seedMode === 'empty' ? 'warning' : 'success'}>
                            {SEED_BADGE[acc.seedMode]}
                          </Badge>
                        </div>
                        <ArrowRight className="h-4 w-4 text-neutral-400" aria-hidden="true" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-neutral-300/90">
            <CardHeader className="border-b-2 border-neutral-100 pb-4">
              <CardTitle className="text-xl">Cadastro de Nova Empresa</CardTitle>
              <p className="text-sm text-neutral-600">
                Crie sua conta personalizada (mockada) com dados próprios e escolha a visão ADM ou
                Funcionário.
              </p>
            </CardHeader>
            <CardContent className="pt-5">
              <form className="space-y-5" onSubmit={handleSubmitRegister}>
                {/* LIVE HEADER PREVIEW */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-neutral-200 bg-neutral-50/80 p-4">
                  <div className="flex items-center gap-3">
                    <AccountBrandMark account={previewAccount} size="lg" />
                    <div>
                      <div className="text-base font-extrabold text-neutral-950">
                        {previewAccount.companyName}
                      </div>
                      <div className="text-xs text-neutral-500">{previewAccount.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="hidden"
                    />
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{logoDataUrl ? 'Trocar Logo' : 'Enviar Logo'}</span>
                    </Button>
                    {logoDataUrl && (
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => setLogoDataUrl(undefined)}
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </div>

                {!logoDataUrl && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-neutral-600">Cor da marca:</span>
                    <div className="flex gap-1.5">
                      {BRAND_ACCENT_COLORS.map((color) => (
                        <button
                          key={color.value}
                          type="button"
                          aria-label={color.label}
                          onClick={() => setAccentColor(color.value)}
                          className={cn(
                            'h-6 w-6 rounded-full border-2 transition-transform cursor-pointer',
                            accentColor === color.value
                              ? 'scale-110 border-neutral-950 ring-2 ring-neutral-950/20'
                              : 'border-white shadow-xs',
                          )}
                          style={{ backgroundColor: color.value }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-company">Nome da Empresa *</Label>
                    <Input
                      id="reg-company"
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="Ex: Vidraçaria Habitar"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-subtitle">Segmento / Subtítulo</Label>
                    <Input
                      id="reg-subtitle"
                      type="text"
                      value={subtitle}
                      onChange={(e) => setSubtitle(e.target.value)}
                      placeholder="Sistema Comercial & Orçamentos"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-user">Seu Nome *</Label>
                    <Input
                      id="reg-user"
                      type="text"
                      value={userName}
                      onChange={(e) => setUserName(e.target.value)}
                      placeholder="Ex: Ana Paula"
                      required
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email">E-mail (mock)</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      value={userEmail}
                      onChange={(e) => setUserEmail(e.target.value)}
                      placeholder="ana@vidracaria.com.br"
                    />
                  </div>
                </div>

                {/* ROLE TYPE PICKER */}
                <div className="space-y-2">
                  <Label>Perfil de Visão</Label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setRoleType('adm')}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all cursor-pointer',
                        roleType === 'adm'
                          ? 'border-neutral-950 bg-neutral-50'
                          : 'border-neutral-200 bg-white hover:border-neutral-400',
                      )}
                    >
                      <ShieldCheck className="h-5 w-5 shrink-0 text-neutral-950 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-neutral-950">
                          Administrador (ADM)
                        </div>
                        <div className="text-xs text-neutral-500">
                          Acesso total: Orçamentos, PDV, Estoque, Cadastro de Produtos e Financeiro.
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRoleType('funcionario')}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all cursor-pointer',
                        roleType === 'funcionario'
                          ? 'border-neutral-950 bg-neutral-50'
                          : 'border-neutral-200 bg-white hover:border-neutral-400',
                      )}
                    >
                      <User className="h-5 w-5 shrink-0 text-sky-700 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-neutral-950">Funcionário</div>
                        <div className="text-xs text-neutral-500">
                          Visão operacional: cria orçamentos, opera PDV e consulta estoque (sem
                          Financeiro).
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* INITIAL DATA MODE */}
                <div className="space-y-2">
                  <Label>Estado Inicial da Conta</Label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSeedMode('empty')}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all cursor-pointer',
                        seedMode === 'empty'
                          ? 'border-neutral-950 bg-neutral-50'
                          : 'border-neutral-200 bg-white hover:border-neutral-400',
                      )}
                    >
                      <Sparkles className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-neutral-950">
                          Conta Totalmente Limpa
                        </div>
                        <div className="text-xs text-neutral-500">
                          Comece do zero sem nenhum produto, orçamento ou venda pré-cadastrada.
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSeedMode('default')}
                      className={cn(
                        'flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-all cursor-pointer',
                        seedMode === 'default'
                          ? 'border-neutral-950 bg-neutral-50'
                          : 'border-neutral-200 bg-white hover:border-neutral-400',
                      )}
                    >
                      <Building2 className="h-5 w-5 shrink-0 text-neutral-700 mt-0.5" />
                      <div>
                        <div className="text-sm font-bold text-neutral-950">
                          Com Dados de Exemplo
                        </div>
                        <div className="text-xs text-neutral-500">
                          Já vem preenchida com chapas, orçamentos e vendas para explorar.
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {error && <p className="text-sm font-semibold text-red-700">{error}</p>}

                <div className="flex justify-end gap-2 pt-2">
                  <Button variant="outline" onClick={onCancel}>
                    Cancelar
                  </Button>
                  <Button type="submit">
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>Criar Conta e Entrar</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
