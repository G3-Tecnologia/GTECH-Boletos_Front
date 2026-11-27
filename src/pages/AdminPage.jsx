import { useState, useCallback, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { cleanAlphanumeric } from '../utils/formatters';
import { authService } from '../services/authService';

const ADMIN_SESSION_KEY = 'gtech_admin_session';

export default function AdminPage() {

  // Estado de Autenticação Admin
  const [adminToken, setAdminToken] = useState(() => {
    try {
      const stored = sessionStorage.getItem(ADMIN_SESSION_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.expiresAt && Date.now() < parsed.expiresAt) {
          return parsed.token;
        }
        sessionStorage.removeItem(ADMIN_SESSION_KEY);
      }
    } catch {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    }
    return null;
  });

  // Formulário de Login Admin
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Consulta de Senha de Clientes
  const [searchDoc, setSearchDoc] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [credentialResult, setCredentialResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Fecha o modal de confirmação de saída no ESC
  useEffect(() => {
    if (!showLogoutConfirm) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setShowLogoutConfirm(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showLogoutConfirm]);

  // Login Admin
  const handleAdminLogin = useCallback(async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoggingIn(true);

    try {
      const response = await authService.loginAdmin(username, password);
      if (response && response.token) {
        const session = {
          token: response.token,
          expiresAt: Date.now() + 12 * 60 * 60 * 1000,
        };
        sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
        setAdminToken(response.token);
      } else {
        setLoginError('Credenciais administrativas inválidas.');
      }
    } catch (err) {
      setLoginError(err?.message || 'Falha ao autenticar administrador.');
    } finally {
      setIsLoggingIn(false);
    }
  }, [username, password]);

  // Logout Admin
  const handleAdminLogout = useCallback(() => {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setAdminToken(null);
    setCredentialResult(null);
    setSearchHistory([]);
    setSearchDoc('');
    setUsername('');
    setPassword('');
    setShowLogoutConfirm(false);
  }, []);

  // Consulta de Senha
  const handleSearchCredential = useCallback(async (docToSearch) => {
    const targetDoc = cleanAlphanumeric(docToSearch || searchDoc);
    if (!targetDoc || targetDoc.length < 11) {
      setSearchError('Informe um CPF ou CNPJ válido (mínimo 11 caracteres).');
      return;
    }

    setSearchError('');
    setIsSearching(true);
    setCopied(false);
    setCopiedMsg(false);

    try {
      const result = await authService.getCustomerCredentials(targetDoc, adminToken);
      setCredentialResult(result);

      // Adiciona ao histórico de consultas
      setSearchHistory((prev) => {
        const filtered = prev.filter((item) => item.documentRaw !== result.documentRaw);
        return [result, ...filtered].slice(0, 6);
      });
    } catch (err) {
      if (err?.status === 401 || err?.status === 403) {
        handleAdminLogout();
        setLoginError('Sua sessão administrativa expirou. Faça login novamente.');
      } else {
        setSearchError(err?.message || 'Erro ao consultar credenciais do documento.');
      }
    } finally {
      setIsSearching(false);
    }
  }, [searchDoc, adminToken, handleAdminLogout]);

  const handleCopyPassword = useCallback(() => {
    if (!credentialResult?.generatedPassword) return;
    navigator.clipboard.writeText(credentialResult.generatedPassword);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }, [credentialResult]);

  const handleCopySupportMessage = useCallback(() => {
    if (!credentialResult) return;
    const portalUrl = window.location.origin;
    const msg = `Olá! Segue sua chave de acesso para o Portal Financeiro da G3 Tecnologia:\n\n• Documento: ${credentialResult.document}\n• Senha: ${credentialResult.generatedPassword}\n• Link de Acesso: ${portalUrl}\n\nCaso tenha dúvidas, nossa equipe segue à disposição!`;
    navigator.clipboard.writeText(msg);
    setCopiedMsg(true);
    setTimeout(() => setCopiedMsg(false), 2500);
  }, [credentialResult]);

  // Se não estiver logado como Admin: tela de login restrita
  if (!adminToken) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-4 text-slate-100">
        <div className="w-full max-w-md bg-slate-800/90 border border-slate-700/80 rounded-2xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl">
          <div className="text-center mb-6">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-400 flex items-center justify-center font-bold text-2xl shadow-inner mb-3">
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <h1 className="text-xl font-bold tracking-tight text-white">Painel Restrito • SupAdmin</h1>
            <p className="text-xs text-slate-400 mt-1">Gestão Segura de Chaves e Acessos do Portal Financeiro</p>
          </div>

          {loginError && (
            <div className="mb-5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleAdminLogin} autoComplete="off" className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Insira o usuário:</label>
              <input
                type="text"
                autoComplete="off"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
                placeholder="Usuário"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">Insira a senha:</label>
              <input
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500 transition-all"
                placeholder="Senha"
              />
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full py-2.5 px-4 bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-slate-950 font-bold text-sm rounded-xl transition-all shadow-md hover:shadow-amber-500/20 flex items-center justify-center gap-2 cursor-pointer mt-2"
            >
              {isLoggingIn ? (
                <>
                  <div className="w-4 h-4 border-2 border-slate-950 border-t-transparent rounded-full animate-spin" />
                  <span>Autenticando...</span>
                </>
              ) : (
                <>
                  <span>Entrar como Administrador</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                  </svg>
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-4 border-t border-slate-700/60 text-center">
            <Link to="/login" className="text-xs text-slate-400 hover:text-white transition-colors">
              ← Voltar ao Portal do Cliente
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Se logado: Console de Gestão de Senhas
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header Admin */}
      <header className="sticky top-0 z-30 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 shadow-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/40 text-amber-400 flex items-center justify-center font-bold">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white text-base">G3 Tecnologia • Gestão de Acessos</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  SupAdmin
                </span>
              </div>
              <p className="text-[11px] text-slate-400">Consulta determinística de senhas para clientes</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/login"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-slate-400 hover:text-white px-3 py-1.5 rounded-lg border border-slate-800 hover:border-slate-700 bg-slate-900 transition-colors flex items-center gap-1.5"
            >
              <span>Ver Portal</span>
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>

            <button
              type="button"
              onClick={() => setShowLogoutConfirm(true)}
              className="text-xs text-rose-400 hover:text-rose-300 px-3 py-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Sair</span>
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo Principal */}
      <main className="max-w-4xl mx-auto w-full px-4 sm:px-6 py-8 flex-1 space-y-6">
        {/* Card de Busca */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
          <h2 className="text-base font-bold text-white mb-1 flex items-center gap-2">
            <svg className="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span>Consultar Senha por CPF ou CNPJ</span>
          </h2>
          <p className="text-xs text-slate-400 mb-4">
            Suporta formato numérico tradicional ou formato alfanumérico. A senha é gerada matematicamente baseada no documento.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSearchCredential();
            }}
            className="flex flex-col sm:flex-row gap-3"
          >
            <div className="flex-1 relative">
              <input
                type="text"
                autoComplete="off"
                value={searchDoc}
                onChange={(e) => setSearchDoc(e.target.value)}
                placeholder="CPF/CNPJ"
                className="w-full px-4 py-3 bg-slate-950 border border-slate-700 rounded-xl text-white text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              {searchDoc && (
                <button
                  type="button"
                  onClick={() => setSearchDoc('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                >
                  ✕
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isSearching}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-sm rounded-xl transition-all shadow-md hover:shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              {isSearching ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Buscando...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
                  </svg>
                  <span>Consultar Senha</span>
                </>
              )}
            </button>
          </form>

          {searchError && (
            <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
              <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span>{searchError}</span>
            </div>
          )}
        </div>

        {/* Resultado da Consulta */}
        {credentialResult && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6 animate-fadeIn">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div>
                <span className="text-xs text-slate-400 block mb-0.5">Razão Social / Cliente</span>
                <h3 className="text-lg font-bold text-white">
                  {credentialResult.razaoSocial}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-mono text-slate-300 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                    {credentialResult.document}
                  </span>
                  {credentialResult.clientExists ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      ✓ Cadastrado no Banco ({credentialResult.totalBoletos} títulos)
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      ⚠ Sem títulos cadastrados no momento
                    </span>
                  )}
                </div>
              </div>

              {credentialResult.clientExists && (
                <div className="text-right sm:text-right">
                  <span className="text-xs text-slate-400 block">Títulos em Aberto</span>
                  <span className="text-xl font-bold text-amber-400">
                    {credentialResult.boletosPendentes}
                  </span>
                </div>
              )}
            </div>

            {/* Caixa da Senha em Destaque */}
            <div className="p-5 rounded-xl bg-gradient-to-r from-slate-950 to-slate-900 border-2 border-amber-500/40 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-amber-400 uppercase tracking-wider block mb-1">
                  Chave / Senha de Acesso do Cliente
                </span>
                <p className="text-xs text-slate-400">
                  Esta senha é única, permanente e vinculada exclusivamente a este documento.
                </p>
              </div>

              <div className="flex items-center gap-3">
                <div className="px-5 py-2.5 bg-slate-950 border border-amber-500/50 rounded-xl font-mono text-2xl font-extrabold text-amber-300 tracking-wider shadow-inner select-all">
                  {credentialResult.generatedPassword}
                </div>

                <button
                  type="button"
                  onClick={handleCopyPassword}
                  className="px-4 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer shrink-0"
                  title="Copiar Senha"
                >
                  {copied ? (
                    <>
                      <svg className="w-4 h-4 text-emerald-950" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                      <span>Copiado!</span>
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
                      </svg>
                      <span>Copiar Senha</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Ação Rápida de Atendimento */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
              <span>Pronto para enviar ao cliente pelo WhatsApp ou e-mail:</span>
              <button
                type="button"
                onClick={handleCopySupportMessage}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                {copiedMsg ? (
                  <>
                    <span className="text-emerald-400 font-bold">✓ Mensagem Copiada!</span>
                  </>
                ) : (
                  <>
                    <svg className="w-3.5 h-3.5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                    <span>Copiar Modelo de Mensagem de Suporte</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Histórico Recente de Consultas */}
        {searchHistory.length > 0 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
              Consultas Recentes Nesta Sessão
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
              {searchHistory.map((item) => (
                <button
                  key={item.documentRaw}
                  type="button"
                  onClick={() => {
                    setSearchDoc(item.documentRaw);
                    handleSearchCredential(item.documentRaw);
                  }}
                  className="p-3 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 rounded-xl text-left transition-all cursor-pointer group"
                >
                  <p className="text-xs font-bold text-white truncate group-hover:text-amber-400">
                    {item.razaoSocial}
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mt-1">
                    <span>{item.document}</span>
                    <span className="text-amber-300 font-semibold">{item.generatedPassword}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Modal de Confirmação para Sair do Painel Administrativo */}
      {showLogoutConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <div
            className="relative w-full max-w-sm bg-slate-900 rounded-2xl border border-slate-800 p-5 sm:p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Ícone de Alerta */}
            <div className="w-11 h-11 mx-auto rounded-full bg-rose-500/15 border border-rose-500/30 text-rose-400 flex items-center justify-center mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
            </div>

            {/* Texto de Confirmação */}
            <div className="text-center mb-5">
              <h3 className="text-base font-bold text-white">
                Deseja sair do painel administrativo?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Sua sessão SupAdmin será encerrada com segurança e o histórico temporário de consultas desta sessão será limpo.
              </p>
            </div>

            {/* Botões de Ação */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowLogoutConfirm(false)}
                className="flex-1 py-2 px-3 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
              >
                Cancelar
              </button>

              <button
                type="button"
                onClick={handleAdminLogout}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 active:bg-rose-800 text-white font-semibold text-xs transition-colors cursor-pointer shadow-sm"
              >
                Sim, sair
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
