import { Building2, Check, Plus, Trash2, Upload, Users, X } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { cn } from '../lib/cn';
import { BRAND_ACCENT_COLORS, CompanyAccount } from '../services/accountStore';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input, Label } from './ui/input';

interface AccountModalProps {
  isOpen: boolean;
  accounts: CompanyAccount[];
  activeAccount: CompanyAccount;
  onClose: () => void;
  onSwitchAccount: (accountId: string) => void;
  onUpdateAccount: (updated: CompanyAccount) => void;
  onCreateAccount: (input: { companyName: string; userName: string; userRole: string }) => void;
}

export function AccountBrandMark({
  account,
  size = 'md',
}: {
  account: CompanyAccount;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dim =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-12 w-12 rounded-xl' : 'h-10 w-10 rounded-xl';

  if (account.logoDataUrl) {
    return (
      <div
        className={cn(
          dim,
          'overflow-hidden border-2 border-neutral-200 bg-white flex items-center justify-center shrink-0 shadow-xs',
        )}
      >
        <img
          src={account.logoDataUrl}
          alt={`Logo ${account.companyName}`}
          className="h-full w-full object-contain p-0.5"
        />
      </div>
    );
  }

  return (
    <div
      className={cn(
        dim,
        'flex items-center justify-center border-2 border-neutral-950 text-white shrink-0 shadow-xs',
      )}
      style={{ backgroundColor: account.accentColor, borderColor: account.accentColor }}
      aria-hidden="true"
    >
      <svg width={size === 'sm' ? 16 : 20} height={size === 'sm' ? 16 : 20} viewBox="0 0 24 24" fill="none">
        <rect
          x="3.5"
          y="3.5"
          width="17"
          height="17"
          rx="3.5"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        <line x1="12" y1="3.5" x2="12" y2="20.5" stroke="currentColor" strokeWidth="2" />
        <path
          d="M6.5 9L9 6.5M6.5 13L10 9.5"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          opacity="0.75"
        />
      </svg>
    </div>
  );
}

export function AccountModal({
  isOpen,
  accounts,
  activeAccount,
  onClose,
  onSwitchAccount,
  onUpdateAccount,
  onCreateAccount,
}: AccountModalProps) {
  const [tab, setTab] = useState<'empresa' | 'contas'>('empresa');
  const [companyName, setCompanyName] = useState(activeAccount.companyName);
  const [subtitle, setSubtitle] = useState(activeAccount.subtitle);
  const [userName, setUserName] = useState(activeAccount.userName);
  const [accentColor, setAccentColor] = useState(activeAccount.accentColor);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(activeAccount.logoDataUrl);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [showNewAccount, setShowNewAccount] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState('Vendedor');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCompanyName(activeAccount.companyName);
    setSubtitle(activeAccount.subtitle);
    setUserName(activeAccount.userName);
    setAccentColor(activeAccount.accentColor);
    setLogoDataUrl(activeAccount.logoDataUrl);
    setUploadError(null);
    setSavedNotice(false);
  }, [activeAccount, isOpen]);

  if (!isOpen) {
    return null;
  }

  function handleLogoFileChange(event: ChangeEvent<HTMLInputElement>) {
    setUploadError(null);
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Selecione um arquivo de imagem (PNG, JPG, SVG ou WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setUploadError('A imagem deve ter no máximo 2 MB.');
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

  function handleSaveBranding(event: FormEvent) {
    event.preventDefault();
    const trimmedName = companyName.trim() || 'Nome da Empresa';
    onUpdateAccount({
      ...activeAccount,
      companyName: trimmedName,
      subtitle: subtitle.trim() || 'Sistema Comercial & Orçamentos',
      userName: userName.trim() || activeAccount.userName,
      accentColor,
      logoDataUrl,
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  }

  function handleCreateNewAccount(event: FormEvent) {
    event.preventDefault();
    if (!newCompanyName.trim() || !newUserName.trim()) {
      return;
    }
    onCreateAccount({
      companyName: newCompanyName.trim(),
      userName: newUserName.trim(),
      userRole: newUserRole.trim() || 'Operador',
    });
    setNewCompanyName('');
    setNewUserName('');
    setNewUserRole('Vendedor');
    setShowNewAccount(false);
  }

  const previewAccount: CompanyAccount = {
    ...activeAccount,
    companyName: companyName.trim() || 'Nome da Empresa',
    subtitle: subtitle.trim() || 'Sistema Comercial & Orçamentos',
    accentColor,
    logoDataUrl,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Configurações da empresa e troca de conta"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border-2 border-neutral-900 bg-white shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between border-b-2 border-neutral-100 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <AccountBrandMark account={activeAccount} size="sm" />
            <div>
              <h2 className="text-base font-extrabold text-neutral-950">Empresa &amp; Conta</h2>
              <p className="text-xs text-neutral-500">Personalize a marca ou troque de conta</p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Fechar">
            <X className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>

        {/* SUB-TABS */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border-2 border-neutral-200 bg-neutral-100/70 p-1">
            <button
              type="button"
              onClick={() => setTab('empresa')}
              className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer',
                tab === 'empresa'
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'text-neutral-700 hover:bg-white',
              )}
            >
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Nome &amp; Logo</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('contas')}
              className={cn(
                'inline-flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold transition-all cursor-pointer',
                tab === 'contas'
                  ? 'bg-neutral-950 text-white shadow-xs'
                  : 'text-neutral-700 hover:bg-white',
              )}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Trocar Conta ({accounts.length})</span>
            </button>
          </div>
        </div>

        {/* BODY */}
        <div className="p-5">
          {tab === 'empresa' ? (
            <form className="space-y-4" onSubmit={handleSaveBranding}>
              {/* LIVE PREVIEW */}
              <div className="flex items-center gap-3 rounded-xl border-2 border-neutral-200 bg-neutral-50/80 p-3.5">
                <AccountBrandMark account={previewAccount} size="lg" />
                <div className="min-w-0">
                  <div className="truncate text-base font-extrabold text-neutral-950">
                    {previewAccount.companyName}
                  </div>
                  <div className="truncate text-xs text-neutral-500">{previewAccount.subtitle}</div>
                </div>
              </div>

              {/* LOGO UPLOAD */}
              <div className="space-y-2">
                <Label>Logo da Empresa</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleLogoFileChange}
                    className="hidden"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{logoDataUrl ? 'Trocar Imagem' : 'Enviar Logo'}</span>
                  </Button>
                  {logoDataUrl && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setLogoDataUrl(undefined)}
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Remover</span>
                    </Button>
                  )}
                </div>
                {uploadError && <p className="text-xs font-medium text-red-700">{uploadError}</p>}

                {!logoDataUrl && (
                  <div className="flex items-center gap-2 pt-1">
                    <span className="text-xs font-medium text-neutral-500">Cor do ícone:</span>
                    <div className="flex items-center gap-1.5">
                      {BRAND_ACCENT_COLORS.map((color) => (
                        <button
                          key={color.value}
                          type="button"
                          title={color.label}
                          aria-label={`Cor ${color.label}`}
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
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="brand-company-name">Nome da Empresa</Label>
                  <Input
                    id="brand-company-name"
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Ex: Vidraçaria São Paulo"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="brand-subtitle">Subtítulo</Label>
                  <Input
                    id="brand-subtitle"
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Sistema Comercial"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="brand-user-name">Seu Nome</Label>
                  <Input
                    id="brand-user-name"
                    type="text"
                    value={userName}
                    onChange={(e) => setUserName(e.target.value)}
                    placeholder="Ex: João"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs font-semibold text-emerald-700">
                  {savedNotice ? 'Alterações salvas!' : ''}
                </span>
                <div className="flex gap-2">
                  <Button variant="outline" onClick={onClose}>
                    Fechar
                  </Button>
                  <Button type="submit">
                    <Check className="h-4 w-4" aria-hidden="true" />
                    <span>Salvar</span>
                  </Button>
                </div>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                {accounts.map((acc) => {
                  const isActive = acc.id === activeAccount.id;
                  return (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => {
                        onSwitchAccount(acc.id);
                        onClose();
                      }}
                      className={cn(
                        'w-full flex items-center justify-between gap-3 rounded-xl border-2 p-3 text-left transition-all cursor-pointer',
                        isActive
                          ? 'border-neutral-950 bg-neutral-50'
                          : 'border-neutral-200 bg-white hover:border-neutral-400',
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <AccountBrandMark account={acc} size="md" />
                        <div className="min-w-0">
                          <div className="truncate text-sm font-bold text-neutral-950">
                            {acc.companyName}
                          </div>
                          <div className="truncate text-xs text-neutral-500">
                            {acc.userName} · {acc.userRole}
                          </div>
                        </div>
                      </div>
                      {isActive ? (
                        <Badge variant="success">Ativa</Badge>
                      ) : (
                        <span className="text-xs font-semibold text-neutral-500 shrink-0">
                          Entrar
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {showNewAccount ? (
                <form
                  onSubmit={handleCreateNewAccount}
                  className="rounded-xl border-2 border-neutral-200 bg-neutral-50/80 p-3.5 space-y-3"
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor="new-acc-company">Nome da Empresa</Label>
                      <Input
                        id="new-acc-company"
                        type="text"
                        value={newCompanyName}
                        onChange={(e) => setNewCompanyName(e.target.value)}
                        placeholder="Ex: Vidros Nova Era"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="new-acc-user">Usuário</Label>
                      <Input
                        id="new-acc-user"
                        type="text"
                        value={newUserName}
                        onChange={(e) => setNewUserName(e.target.value)}
                        placeholder="Ex: Ana Paula"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="new-acc-role">Cargo</Label>
                      <Input
                        id="new-acc-role"
                        type="text"
                        value={newUserRole}
                        onChange={(e) => setNewUserRole(e.target.value)}
                        placeholder="Ex: Vendedora"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="ghost" size="sm" onClick={() => setShowNewAccount(false)}>
                      Cancelar
                    </Button>
                    <Button type="submit" size="sm">
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Criar e Entrar</span>
                    </Button>
                  </div>
                </form>
              ) : (
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowNewAccount(true)}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Adicionar Nova Conta (Mock)</span>
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
