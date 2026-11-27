/**
 * Cliente HTTP centralizado e resiliente para comunicação com o backend Spring Boot.
 * Respeita boas práticas de arquitetura, tratamento de erros RFC 7807 (ProblemDetail),
 * headers de segurança e suporte a download de binários (PDF).
 */

const BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export class ApiError extends Error {
  constructor(message, status = 500, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

/**
 * Recupera o token JWT/HMAC da sessão ativa (seja de cliente ou de administrador)
 * @returns {string | null}
 */
export function getAuthToken() {
  if (typeof window === 'undefined') return null;
  try {
    const clientSession = sessionStorage.getItem('gtech_session');
    if (clientSession) {
      const parsed = JSON.parse(clientSession);
      if (parsed?.expiresAt && Date.now() >= parsed.expiresAt) {
        sessionStorage.removeItem('gtech_session');
      } else if (parsed?.user?.token) {
        return parsed.user.token;
      }
    }
    const adminSession = sessionStorage.getItem('gtech_admin_session');
    if (adminSession) {
      const parsed = JSON.parse(adminSession);
      if (parsed?.expiresAt && Date.now() >= parsed.expiresAt) {
        sessionStorage.removeItem('gtech_admin_session');
      } else if (parsed?.token) {
        return parsed.token;
      }
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Constrói a URL completa anexando query params de forma segura
 * @param {string} endpoint
 * @param {Record<string, any>} params
 * @returns {string}
 */
function buildUrl(endpoint, params = {}) {
  const path = `${BASE_URL.replace(/\/$/, '')}/${endpoint.replace(/^\//, '')}`;
  const base = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:8080';
  const url = new URL(path, base);
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      url.searchParams.append(key, String(value));
    }
  });
  return url.toString();
}

/**
 * Executa uma requisição HTTP JSON
 * @param {string} endpoint
 * @param {RequestInit & { params?: Record<string, any> }} options
 * @returns {Promise<any>}
 */
export async function requestJson(endpoint, options = {}) {
  const { params, headers = {}, ...restOptions } = options;
  const url = buildUrl(endpoint, params);
  const token = getAuthToken();

  const defaultHeaders = {
    Accept: 'application/json',
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  try {
    const response = await fetch(url, {
      ...restOptions,
      headers: defaultHeaders,
    });

    if (!response.ok) {
      let errorDetails = null;
      let errorMessage = `Erro na requisição (${response.status})`;

      try {
        errorDetails = await response.json();
        if (errorDetails?.detail) {
          errorMessage = errorDetails.detail;
        } else if (errorDetails?.title) {
          errorMessage = errorDetails.title;
        }
      } catch {
        // Resposta não é JSON legível
      }

      if (response.status === 401 && typeof window !== 'undefined' && !endpoint.includes('/auth/login')) {
        sessionStorage.removeItem('gtech_session');
        window.dispatchEvent(new CustomEvent('auth:unauthorized'));
      }

      throw new ApiError(errorMessage, response.status, errorDetails);
    }

    if (response.status === 204) {
      return null;
    }

    return await response.json();
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    // Falha de rede / offline
    throw new ApiError(
      'Não foi possível conectar ao servidor. Verifique se o back-end está ativo.',
      0,
      { originalError: error.message }
    );
  }
}

/**
 * Executa uma requisição para download de arquivos binários (ex: PDF do boleto)
 * @param {string} endpoint
 * @param {RequestInit & { params?: Record<string, any> }} options
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
export async function requestBlob(endpoint, options = {}) {
  const { params, headers = {}, ...restOptions } = options;
  const url = buildUrl(endpoint, params);
  const token = getAuthToken();

  const defaultHeaders = {
    Accept: 'application/pdf, application/octet-stream, */*',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  try {
    const response = await fetch(url, {
      ...restOptions,
      headers: defaultHeaders,
    });

    if (!response.ok) {
      let errorMessage = `Falha ao obter arquivo (${response.status})`;
      try {
        const errorJson = await response.json();
        if (errorJson?.detail) errorMessage = errorJson.detail;
      } catch {
        // Fallback para texto padrão
      }
      throw new ApiError(errorMessage, response.status);
    }

    // Extrai o nome do arquivo do header Content-Disposition se disponível
    const disposition = response.headers.get('content-disposition') || '';
    let filename = 'documento.pdf';
    const match = disposition.match(/filename="?([^";\n]+)"?/i);
    if (match && match[1]) {
      filename = match[1].trim();
    }

    const blob = await response.blob();
    return { blob, filename };
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    throw new ApiError(
      'Erro de comunicação ao baixar o arquivo. Verifique se o servidor está ativo.',
      0,
      { originalError: error.message }
    );
  }
}

export const apiClient = {
  get: (endpoint, params = {}, options = {}) =>
    requestJson(endpoint, { ...options, method: 'GET', params }),
  post: (endpoint, body, options = {}) =>
    requestJson(endpoint, { ...options, method: 'POST', body: JSON.stringify(body) }),
  blob: (endpoint, params = {}, options = {}) =>
    requestBlob(endpoint, { ...options, method: 'GET', params }),
  getBaseUrl: () => BASE_URL,
};

export default apiClient;

