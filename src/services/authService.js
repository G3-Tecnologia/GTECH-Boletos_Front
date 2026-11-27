import apiClient from './apiClient';

export const authService = {
  /**
   * Realiza login do cliente validando CPF/CNPJ e a senha vinculada
   * @param {string} document
   * @param {string} password
   */
  async loginCustomer(document, password) {
    return apiClient.post('/auth/login', { document, password });
  },

  /**
   * Autentica o usuário administrador no painel restrito
   * @param {string} username
   * @param {string} password
   */
  async loginAdmin(username, password) {
    return apiClient.post('/admin/auth/login', { username, password });
  },

  /**
   * Consulta a senha e informações do cliente a partir do CPF/CNPJ via POST seguro
   * (nenhum documento trafega na URL). Requer token administrativo.
   * @param {string} document
   * @param {string} token
   */
  async getCustomerCredentials(document, token) {
    return apiClient.post(
      '/admin/credentials',
      { document },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
  },
};

export default authService;
