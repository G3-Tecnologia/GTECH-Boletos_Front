import { useState, useMemo, useEffect, useCallback } from 'react';
import { boletoService } from '../services/boletoService';
import Header from '../components/Header';
import StatsCards from '../components/StatsCards';
import OverdueAlert from '../components/OverdueAlert';
import SearchBar from '../components/SearchBar';
import BoletoTable from '../components/BoletoTable';

export default function DashboardPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('todos');
  const [sortBy, setSortBy] = useState('recente');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [apiError, setApiError] = useState(null);
  const [remoteBoletos, setRemoteBoletos] = useState([]);

  /**
   * Busca boletos do backend conectado à base de dados real
   */
  const carregarBoletos = useCallback(async () => {
    setApiError(null);
    try {
      const response = await boletoService.listarBoletos({
        size: 100,
      });

      if (response && Array.isArray(response.items)) {
        setRemoteBoletos(response.items);
      } else {
        setRemoteBoletos([]);
      }
    } catch (err) {
      console.error('Falha ao obter boletos do servidor:', err);
      setApiError(err.message || 'Não foi possível carregar os boletos do servidor.');
      setRemoteBoletos([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    carregarBoletos();
  }, [carregarBoletos]);

  // Boletos ativos para o contexto do usuário
  const userBoletos = useMemo(() => {
    return remoteBoletos;
  }, [remoteBoletos]);

  // Contadores para os filtros de status calculados em passagem única O(N)
  const counts = useMemo(() => {
    let pago = 0;
    let pendente = 0;
    let vencido = 0;
    for (const b of userBoletos) {
      if (b.status === 'pago') pago++;
      else if (b.status === 'pendente') pendente++;
      else if (b.status === 'vencido') vencido++;
    }
    return {
      todos: userBoletos.length,
      pago,
      pendente,
      vencido,
    };
  }, [userBoletos]);

  // Boletos filtrados e ordenados na visualização
  const filteredBoletos = useMemo(() => {
    let list = [...userBoletos];

    // Filtro por status
    if (statusFilter !== 'todos') {
      list = list.filter((b) => b.status === statusFilter);
    }

    // Filtro por busca de texto
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase().trim();
      list = list.filter(
        (b) =>
          (b.descricao && b.descricao.toLowerCase().includes(term)) ||
          (b.nossoNumero && b.nossoNumero.toLowerCase().includes(term)) ||
          (b.banco && b.banco.toLowerCase().includes(term)) ||
          (b.razaoSocial && b.razaoSocial.toLowerCase().includes(term)) ||
          (b.cpfCnpj && b.cpfCnpj.includes(term)) ||
          (b.linhaDigitavel && b.linhaDigitavel.includes(term)) ||
          (b.beneficiario && b.beneficiario.toLowerCase().includes(term)) ||
          String(b.valor).includes(term)
      );
    }

    // Ordenação configurável
    if (sortBy === 'vencimento_proximo') {
      list.sort((a, b) => new Date(a.dataVencimento) - new Date(b.dataVencimento));
    } else if (sortBy === 'maior_valor') {
      list.sort((a, b) => b.valor - a.valor);
    } else if (sortBy === 'menor_valor') {
      list.sort((a, b) => a.valor - b.valor);
    } else {
      const statusWeight = { vencido: 0, pendente: 1, pago: 2 };
      list.sort((a, b) => {
        if (statusWeight[a.status] !== statusWeight[b.status]) {
          return statusWeight[a.status] - statusWeight[b.status];
        }
        return new Date(b.dataEmissao || b.dataVencimento) - new Date(a.dataEmissao || a.dataVencimento);
      });
    }

    return list;
  }, [userBoletos, statusFilter, searchTerm, sortBy]);

  // Ação de atualização com rotação das setas
  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await carregarBoletos();
    resetFilters();
    setIsRefreshing(false);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setStatusFilter('todos');
    setSortBy('recente');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 flex flex-col justify-between transition-colors">
      {/* Header Institucional Fixo */}
      <Header />

      {/* Conteúdo Principal */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-4 sm:space-y-5">
        {/* Banner de Status da Conexão Backend */}
        {apiError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse shrink-0" />
              <span>
                <strong>Atenção:</strong> {apiError}
              </span>
            </div>
            <button
              type="button"
              onClick={carregarBoletos}
              className="px-3 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-medium text-xs transition-colors shrink-0 cursor-pointer"
            >
              Tentar reconectar
            </button>
          </div>
        )}

        {/* Barra Superior de Título e Ação de Atualização */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white tracking-tight">
                Boletos Bancários
              </h1>
              {!apiError && !isLoading && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                  API Conectada
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Consulta de títulos em cobrança e emissão de segundas vias
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Botão de Atualizar com Animação de Rotação */}
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing || isLoading}
              className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-75 shadow-sm"
              title="Sincronizar com o banco de dados"
            >
              <svg
                className={`w-3.5 h-3.5 text-blue-600 dark:text-blue-400 transition-transform ${
                  isRefreshing || isLoading ? 'animate-spin' : ''
                }`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
              </svg>
              <span>{isRefreshing || isLoading ? 'Sincronizando...' : 'Atualizar'}</span>
            </button>
          </div>
        </div>

        {/* Alerta de Vencimento / Adimplência */}
        <OverdueAlert
          boletos={userBoletos}
          onSelectOverdueFilter={() => setStatusFilter('vencido')}
        />

        {/* Resumo da Carteira (Stats Cards) */}
        <StatsCards
          boletos={userBoletos}
          activeFilter={statusFilter}
          onSelectFilter={setStatusFilter}
        />

        {/* Busca, Filtros e Lista de Boletos */}
        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Relação de Documentos
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
              {filteredBoletos.length} de {userBoletos.length} título{userBoletos.length !== 1 ? 's' : ''}
            </span>
          </div>

          <SearchBar
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            statusFilter={statusFilter}
            onStatusFilterChange={setStatusFilter}
            sortBy={sortBy}
            onSortChange={setSortBy}
            counts={counts}
          />

          {isLoading ? (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center shadow-sm">
              <svg className="w-8 h-8 mx-auto animate-spin text-blue-600 mb-3" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth={4} />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Carregando títulos bancários da base de dados...
              </p>
            </div>
          ) : (
            <BoletoTable
              boletos={filteredBoletos}
              onResetFilters={resetFilters}
            />
          )}
        </div>
      </main>

      {/* Rodapé Corporativo Limpo */}
      <footer className="w-full bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 mt-10 py-4 px-6 text-xs text-slate-500 dark:text-slate-400 transition-colors">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-semibold text-slate-700 dark:text-slate-300">Portal Financeiro</span>
            <span>— Sistema Integrado de Gestão de Recebíveis</span>
          </div>
          <div className="text-slate-400 dark:text-slate-500">
            Ambiente Seguro • © {new Date().getFullYear()} Todos os direitos reservados.
          </div>
        </div>
      </footer>
    </div>
  );
}
