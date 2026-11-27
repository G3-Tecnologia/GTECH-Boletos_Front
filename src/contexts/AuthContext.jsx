/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useCallback, useMemo, useEffect } from 'react';
import { cleanAlphanumeric, formatDocument, validateDocument } from '../utils/formatters';
import { authService } from '../services/authService';

/**
 * Contexto de autenticação corporativo
 * Gerencia sessão, validação com o backend financeiro e controle de tentativas.
 */

const DEFAULT_AUTH_CONTEXT = {
  user: null,
  isAuthenticated: false,
  login: async () => ({ success: false, error: 'Provedor de autenticação indisponível' }),
  logout: () => {},
  loginAttempts: 0,
  isLockedOut: false,
};

const AuthContext = createContext(DEFAULT_AUTH_CONTEXT);

const SESSION_KEY = 'gtech_session';
const MAX_LOGIN_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000; // 5 minutos

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const stored = sessionStorage.getItem(SESSION_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.expiresAt && Date.now() < parsed.expiresAt) {
          return parsed.user;
        }
        sessionStorage.removeItem(SESSION_KEY);
      }
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
    }
    return null;
  });

  const [loginAttempts, setLoginAttempts] = useState(0);
  const [lockoutUntil, setLockoutUntil] = useState(null);

  /**
   * Realiza autenticação do cliente contra a API real do banco de dados
   * @param {string} document - CPF ou CNPJ informado
   * @param {string} password - Senha de acesso
   * @returns {Promise<{ success: boolean, error?: string }>}
   */
  const login = useCallback(
    async (document, password) => {
      if (lockoutUntil && Date.now() < lockoutUntil) {
        const remainingMinutes = Math.ceil((lockoutUntil - Date.now()) / 60000);
        return {
          success: false,
          error: `Muitas tentativas. Aguarde ${remainingMinutes} minuto(s) para tentar novamente.`,
        };
      }

      if (lockoutUntil && Date.now() >= lockoutUntil) {
        setLockoutUntil(null);
        setLoginAttempts(0);
      }

      const rawDoc = cleanAlphanumeric(document);
      const docValidation = validateDocument(document);

      if (!docValidation.valid) {
        return {
          success: false,
          error: 'Informe um CPF ou CNPJ válido.',
        };
      }

      if (!password || password.trim().length < 4) {
        return {
          success: false,
          error: 'Informe a senha de acesso vinculada ao seu documento.',
        };
      }

      try {
        const response = await authService.loginCustomer(rawDoc, password.trim());

        setLoginAttempts(0);
        setLockoutUntil(null);

        const safeUser = {
          id: `usr_${rawDoc}`,
          name: response.razaoSocial || `Cliente ${rawDoc.slice(-4)}`,
          document: response.document || formatDocument(rawDoc),
          documentRaw: rawDoc,
          token: response.token,
          type: rawDoc.length > 11 ? 'PJ' : 'PF',
        };

        // Salva sessão segura com expiração de 4 horas
        const session = {
          user: safeUser,
          expiresAt: Date.now() + 4 * 60 * 60 * 1000,
        };

        sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
        setUser(safeUser);

        return { success: true };
      } catch (err) {
        const newAttempts = loginAttempts + 1;
        setLoginAttempts(newAttempts);

        if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
          setLockoutUntil(Date.now() + LOCKOUT_DURATION_MS);
          return {
            success: false,
            error: 'Conta bloqueada temporariamente por excesso de tentativas. Aguarde 5 minutos.',
          };
        }

        const msg = err?.message || 'Falha ao autenticar. Verifique o documento e a senha digitada.';
        return {
          success: false,
          error: `${msg} (Tentativa ${newAttempts} de ${MAX_LOGIN_ATTEMPTS})`,
        };
      }
    },
    [loginAttempts, lockoutUntil]
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  useEffect(() => {
    function handleUnauthorized() {
      logout();
    }
    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, [logout]);

  const isAuthenticated = useMemo(() => !!user, [user]);

  const contextValue = useMemo(
    () => ({
      user,
      isAuthenticated,
      login,
      logout,
      loginAttempts,
      isLockedOut: lockoutUntil && Date.now() < lockoutUntil,
    }),
    [user, isAuthenticated, login, logout, loginAttempts, lockoutUntil]
  );

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  return context || DEFAULT_AUTH_CONTEXT;
}
