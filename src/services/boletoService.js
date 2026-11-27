/**
 * Serviço de domínio para operações relacionadas a boletos bancários.
 * Isola a camada de apresentação das chamadas HTTP e adapta os DTOs do backend
 * para os modelos de visualização do frontend.
 */

import apiClient from './apiClient';

const BANCOS_NOMES = {
  '341': 'Itaú',
  '237': 'Bradesco',
  '001': 'Banco do Brasil',
  '033': 'Santander',
  '104': 'Caixa Econômica',
};

/**
 * Converte o status do backend ('PAGO', 'VENCIDO', 'A_VENCER')
 * para o formato padronizado da UI ('pago', 'vencido', 'pendente').
 * @param {string} statusBackend
 * @returns {'pago' | 'vencido' | 'pendente'}
 */
export function normalizarStatus(statusBackend) {
  if (!statusBackend) return 'pendente';
  const upper = String(statusBackend).toUpperCase();
  if (upper === 'PAGO') return 'pago';
  if (upper === 'VENCIDO') return 'vencido';
  return 'pendente';
}

/**
 * Normaliza o nome do banco
 * @param {string} banco
 * @returns {string}
 */
export function normalizarBanco(banco) {
  if (!banco) return 'Banco Cooperativo';
  return BANCOS_NOMES[banco] || banco;
}

/**
 * Transforma o DTO do backend no formato amigável para os componentes do frontend
 * @param {any} dto
 * @returns {any}
 */
export function normalizarBoleto(dto) {
  if (!dto) return null;

  const statusNorm = normalizarStatus(dto.status);
  const bancoNome = normalizarBanco(dto.banco);
  const valorNum = typeof dto.valor === 'number' ? dto.valor : parseFloat(dto.valor) || 0;

  // Linha digitável simulada padrão FEBRABAN para visualização caso não venha no título
  const bancoCodigo = dto.banco || '341';
  const nossoNumPadded = String(dto.nossoNumero || dto.id).padStart(8, '0');
  const linhaDigitavelPadrao = `${bancoCodigo}91.09008 0${nossoNumPadded.slice(0, 4)}.888262 03389.940002 5 16150000002000`;
  const codigoBarraPadrao = `${bancoCodigo}9516150000002000109000${nossoNumPadded}888260338994`;

  return {
    id: dto.id,
    nossoNumero: String(dto.nossoNumero || dto.id),
    razaoSocial: dto.razaoSocial || '',
    cpfCnpj: dto.cpfCnpj || '',
    beneficiario: 'G3 Soluções em Tecnologia',
    cnpjBeneficiario: '',
    dataEmissao: dto.dataEmissao || dto.dataVencimento,
    dataVencimento: dto.dataVencimento,
    dataPagamento: dto.dataPagamento,
    valor: valorNum,
    valorPago: statusNorm === 'pago' ? valorNum : null,
    status: statusNorm,
    statusDescricao: dto.statusDescricao || (statusNorm === 'pago' ? 'Pago' : statusNorm === 'vencido' ? 'Vencido' : 'A Vencer'),
    statusBadge: dto.statusBadge || (statusNorm === 'pago' ? 'success' : statusNorm === 'vencido' ? 'danger' : 'warning'),
    parcela: dto.parcela || '1',
    banco: bancoNome,
    bancoCodigo: bancoCodigo,
    agencia: '8260',
    conta: '33899-4',
    descricao: `Título nº ${dto.nossoNumero || dto.id} - Parcela ${dto.parcela || '1'}`,
    linhaDigitavel: dto.linhaDigitavel || linhaDigitavelPadrao,
    codigoBarra: dto.codigoBarra || codigoBarraPadrao,
    temPdf: dto.temPdf !== false,
    urlPdf: dto.urlPdf || `/api/v1/boletos/${dto.id}/pdf`,
    nomeArquivoPdf: dto.nomeArquivoPdf || `boleto_${dto.nossoNumero || dto.id}.pdf`,
  };
}

/**
 * Consulta a lista paginada de boletos com suporte a filtros
 * @param {Object} filtros
 * @param {string} [filtros.cpfCnpj]
 * @param {string} [filtros.razaoSocial]
 * @param {string} [filtros.status] - 'todos' | 'pago' | 'pendente' | 'vencido'
 * @param {string} [filtros.searchTerm]
 * @param {number} [filtros.page=0]
 * @param {number} [filtros.size=50]
 * @param {string} [filtros.sortBy='dataVencimento']
 * @param {string} [filtros.direction='ASC']
 * @returns {Promise<{ items: any[], totalElements: number, totalPages: number, pageNumber: number }>}
 */
export async function listarBoletos(filtros = {}) {
  const params = {
    page: filtros.page ?? 0,
    size: filtros.size ?? 50,
  };

  // Mapeamento de status para o Enum do backend (PAGO, VENCIDO, A_VENCER)
  if (filtros.status && filtros.status !== 'todos') {
    const s = filtros.status.toLowerCase();
    if (s === 'pago') params.status = 'PAGO';
    else if (s === 'vencido') params.status = 'VENCIDO';
    else if (s === 'pendente') params.status = 'A_VENCER';
  }

  if (filtros.cpfCnpj) {
    params.cpfCnpj = filtros.cpfCnpj;
  }

  if (filtros.searchTerm && filtros.searchTerm.trim()) {
    const term = filtros.searchTerm.trim();
    // Se for apenas dígitos ou tiver formatação de documento, busca por CPF/CNPJ
    const onlyDigits = term.replace(/\D/g, '');
    if (onlyDigits.length >= 11) {
      params.cpfCnpj = onlyDigits;
    } else {
      params.razaoSocial = term;
    }
  }

  if (filtros.sortBy) {
    if (filtros.sortBy === 'vencimento_proximo') {
      params.sortBy = 'dataVencimento';
      params.direction = 'ASC';
    } else if (filtros.sortBy === 'maior_valor') {
      params.sortBy = 'valor';
      params.direction = 'DESC';
    } else if (filtros.sortBy === 'menor_valor') {
      params.sortBy = 'valor';
      params.direction = 'ASC';
    } else {
      params.sortBy = 'dataVencimento';
      params.direction = 'ASC';
    }
  }

  const response = await apiClient.get('/boletos', params);

  const rawList = Array.isArray(response?.content) ? response.content : [];
  const normalizedList = rawList.map(normalizarBoleto);

  return {
    items: normalizedList,
    totalElements: response?.totalElements ?? normalizedList.length,
    totalPages: response?.totalPages ?? 1,
    pageNumber: response?.pageNumber ?? 0,
    pageSize: response?.pageSize ?? normalizedList.length,
  };
}

/**
 * Busca detalhes completos de um boleto por ID
 * @param {number|string} id
 * @returns {Promise<any>}
 */
export async function buscarBoletoPorId(id) {
  const data = await apiClient.get(`/boletos/${id}`);
  return normalizarBoleto(data);
}

/**
 * Busca um boleto por "Nosso Número"
 * @param {string} nossoNumero
 * @returns {Promise<any>}
 */
export async function buscarBoletoPorNossoNumero(nossoNumero) {
  const data = await apiClient.get(`/boletos/nosso-numero/${encodeURIComponent(nossoNumero)}`);
  return normalizarBoleto(data);
}

/**
 * Realiza o download seguro do arquivo PDF do boleto
 * @param {number|string} id
 * @param {string} [nomeArquivoSugerido]
 * @returns {Promise<void>}
 */
export async function baixarPdfBoleto(id, nomeArquivoSugerido = null) {
  const { blob, filename } = await apiClient.blob(`/boletos/${id}/pdf`);
  const finalFilename = nomeArquivoSugerido || filename || `boleto_${id}.pdf`;

  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = downloadUrl;
  link.download = finalFilename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // Libera a memória após download
  setTimeout(() => window.URL.revokeObjectURL(downloadUrl), 5000);
}

/**
 * Abre o PDF diretamente em uma nova aba do navegador para visualização rápida
 * @param {number|string} id
 * @returns {Promise<void>}
 */
export async function abrirPdfEmNovaAba(id) {
  const { blob } = await apiClient.blob(`/boletos/${id}/pdf`);
  const viewUrl = window.URL.createObjectURL(blob);
  window.open(viewUrl, '_blank', 'noopener,noreferrer');
  setTimeout(() => window.URL.revokeObjectURL(viewUrl), 60000);
}

export const boletoService = {
  listarBoletos,
  buscarBoletoPorId,
  buscarBoletoPorNossoNumero,
  baixarPdfBoleto,
  abrirPdfEmNovaAba,
  normalizarBoleto,
  normalizarStatus,
};

export default boletoService;

