import { useState, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { formatDocument, cleanAlphanumeric, validateDocument } from '../utils/formatters';
import HelpModal from '../components/HelpModal';

export default function LoginPage() {
  const { login, isLockedOut } = useAuth();
  const { toggleTheme, isDark } = useTheme();
  const [document, setDocument] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberDoc, setRememberDoc] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [showForgotPasswordMsg, setShowForgotPasswordMsg] = useState(false);

  const docDigits = cleanAlphanumeric(document);
  const docValidation = validateDocument(document);
  const docType = docDigits.length > 11 ? 'CNPJ' : 'CPF';

  const handleDocumentChange = useCallback((e) => {
    const raw = cleanAlphanumeric(e.target.value);
    if (raw.length <= 18) {
      setDocument(formatDocument(raw));
    }
  }, []);

  const handleSubmit = useCallback(
    async (e) => {
      e.preventDefault();
      setError('');

      const rawDoc = cleanAlphanumeric(document);
      if (rawDoc.length < 11 || rawDoc.length > 18) {
        setError('Por favor, informe um CPF ou CNPJ válido.');
        return;
      }

      if (!password || password.trim().length < 4) {
        setError('Por favor, informe a senha de acesso vinculada ao documento.');
        return;
      }

      setIsLoading(true);

      const result = await login(document, password);

      if (!result.success) {
        setError(result.error);
      }

      setIsLoading(false);
    },
    [document, password, login]
  );

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col justify-between text-slate-800 dark:text-slate-100 transition-colors">
      {/* Barra Superior Institucional Responsiva */}
      <header className="sticky top-0 z-30 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors shadow-xs">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo e Título */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-sm shrink-0">
              <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
            </div>
            <div className="min-w-0 flex items-center">
              <span className="text-sm xs:text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight truncate">
                Portal <span className="text-blue-600 dark:text-blue-400">Financeiro</span>
              </span>
              <span className="hidden md:inline-block ml-2.5 text-xs text-slate-400 dark:text-slate-500 font-normal border-l border-slate-200 dark:border-slate-700 pl-2.5 whitespace-nowrap">
                Consulta de Títulos e Boletos
              </span>
            </div>
          </div>

          {/* Ações da Direita */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            {/* Botão de Ajuda */}
            <button
              type="button"
              onClick={() => setIsHelpOpen(true)}
              className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-600 text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Central de Atendimento e Ajuda"
            >
              <svg className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-blue-600 dark:text-blue-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a.75.75 0 01-.849-.849c.14-.653.407-1.268.78-1.802A7.986 7.986 0 013 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
              </svg>
              <span>Ajuda</span>
            </button>

            {/* Botão Dark / Light Mode */}
            <button
              type="button"
              onClick={toggleTheme}
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 transition-all cursor-pointer flex items-center justify-center shadow-xs"
              title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
              aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            >
              {isDark ? (
                <svg className="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                </svg>
              ) : (
                <svg className="w-4 h-4 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Card de Login Centralizado */}
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md">
          {/* Caixa de Entrada */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-[0_4px_20px_rgba(0,0,0,0.05)] p-6 sm:p-8 transition-colors">
            {/* Título do Card */}
            <div className="mb-6">
              <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Acesse seus títulos
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Informe seus dados para consultar boletos e emitir segundas vias.
              </p>
            </div>

            {/* Mensagem de Erro com Ícone */}
            {error && (
              <div
                role="alert"
                className="mb-5 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5"
              >
                <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
                <span>{error}</span>
              </div>
            )}

            {/* Formulário de Login */}
            <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
              {/* Campo Documento (CPF / CNPJ) */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="document-input" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Insira seu acesso:
                  </label>
                  {docDigits.length > 0 && (
                    <span className="text-[11px] font-medium text-slate-400">
                      {docType} ({docDigits.length}/{docType === 'CPF' ? 11 : 14})
                    </span>
                  )}
                </div>

                <div className="relative">
                  <input
                    id="document-input"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    value={document}
                    onChange={handleDocumentChange}
                    placeholder="CPF/CNPJ"
                    disabled={isLoading || isLockedOut}
                    maxLength={18}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                  />
                  {docValidation.valid && (
                    <span className="absolute right-3 top-3 text-emerald-500" title="Documento válido">
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                      </svg>
                    </span>
                  )}
                </div>
              </div>

              {/* Campo Senha */}
              <div>
                <div className="mb-1.5">
                  <label htmlFor="password-input" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Insira sua senha:
                  </label>
                </div>

                <div className="relative">
                  <input
                    id="password-input"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Senha"
                    disabled={isLoading || isLockedOut}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                    title={showPassword ? 'Ocultar senha' : 'Ver senha'}
                  >
                    {showPassword ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              {/* Opções Auxiliares: Lembrar Documento & Esqueceu a Senha */}
              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberDoc}
                    onChange={(e) => setRememberDoc(e.target.checked)}
                    className="w-3.5 h-3.5 rounded text-blue-600 border-slate-300 dark:border-slate-700 focus:ring-blue-500"
                  />
                  <span className="text-xs text-slate-600 dark:text-slate-400">Lembrar meu documento</span>
                </label>

                <button
                  type="button"
                  onClick={() => setShowForgotPasswordMsg((prev) => !prev)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:underline cursor-pointer font-medium"
                >
                  Esqueceu a senha?
                </button>
              </div>

              {/* Mensagem curta para contato com o suporte */}
              {showForgotPasswordMsg && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800/80 text-xs text-blue-900 dark:text-blue-200 animate-in fade-in duration-150"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2">
                      <svg className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
                      </svg>
                      <div className="space-y-1">
                        <p>
                          Para redefinir sua senha, entre em contato com o nosso <strong>suporte</strong>.
                        </p>
                        <a
                          href="https://wa.me/558195630100?text=Ol%C3%A1!%20Esqueci%20minha%20senha%20do%20Portal%20Financeiro%20e%20preciso%20de%20ajuda%20para%20recuperar."
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400 hover:underline pt-0.5"
                        >
                          <span>Falar no WhatsApp</span>
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                          </svg>
                        </a>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setShowForgotPasswordMsg(false)}
                      className="text-blue-400 hover:text-blue-600 dark:hover:text-blue-200 text-sm font-bold leading-none cursor-pointer p-0.5"
                      title="Fechar aviso"
                    >
                      ×
                    </button>
                  </div>
                </div>
              )}

              {/* Botão Entrar */}
              <button
                type="submit"
                disabled={isLoading || isLockedOut}
                className="w-full mt-2 py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-sm rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Validando credenciais...</span>
                  </>
                ) : (
                  <>
                    <span>Entrar no Sistema</span>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Selos de Confiança e Ajuda */}
          <div className="mt-6 text-center space-y-2">
            <div className="flex items-center justify-center gap-4 text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1">
                <svg className="w-3.5 h-3.5 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
                Proteção SSL 256-bit
              </span>
              <span>•</span>
              <span>Conformidade LGPD</span>
            </div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500">
              Precisa de ajuda para acessar? Ligue <strong className="text-slate-600 dark:text-slate-300 font-medium">+55 81 9563-0100</strong>
            </p>
          </div>
        </div>
      </main>

      {/* Rodapé Simples e Corporativo */}
      <footer className="w-full bg-white dark:bg-slate-900 border-t border-slate-200/80 dark:border-slate-800 py-4 px-6 text-center text-xs text-slate-500 dark:text-slate-400 transition-colors">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>Portal Financeiro — Sistema de Gestão de Títulos e Boletos</span>
          <span>© {new Date().getFullYear()} Todos os direitos reservados.</span>
        </div>
      </footer>

      {/* Modal de Ajuda com o Assistente Virtual da G3 */}
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
    </div>
  );
}
