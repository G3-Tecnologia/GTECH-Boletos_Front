# 💳 GTECH Financeiro — Visualização e Gestão de Boletos Bancários

Aplicação web front-end desenvolvida com **React**, **Vite** e **Tailwind CSS v4** para consulta, busca e gestão de títulos e boletos bancários (pagos, pendentes e em atraso).

---

## 🚀 Tecnologias Utilizadas

- **React 18** (SPA com Hooks e Context API)
- **Tailwind CSS v4** (Design system baseado em paleta de azuis corporativos)
- **Vite 5** (Build tool e ambiente de desenvolvimento rápido)
- **React Router Dom v6** (Roteamento com rotas públicas e protegidas por autenticação)

---

## 🔒 Regras de Segurança Implementadas no Front-end

1. **Validação Rigorosa de Documentos (CPF e CNPJ)**:
   - Cálculo e validação dos dígitos verificadores (algoritmo Módulo 11).
   - Rejeição de sequências inválidas conhecidas (e.g. `111.111.111-11`).
   - Máscara dinâmica aplicada automaticamente de acordo com o número de dígitos.

2. **Proteção Contra Ataques de Força Bruta (Brute-Force)**:
   - Bloqueio temporário do formulário após 5 tentativas consecutivas incorretas (lockout de 5 minutos).
   - Feedback visual claro informando o número de tentativas restantes.

3. **Gerenciamento Seguro de Sessão**:
   - Uso de `sessionStorage` (limpa ao fechar a aba/navegador, minimizando riscos em computadores compartilhados).
   - Expiração automática de sessão após 30 minutos de inatividade.
   - Rotas protegidas (`ProtectedRoute`) que impedem o acesso ao dashboard sem credenciais válidas.

4. **Sanitização de Entradas (Prevenção de XSS)**:
   - Sanitização de inputs de texto e queries de busca antes de renderização no DOM.

---

## 📋 Funcionalidades Principais

- **Autenticação Unificada por CPF ou CNPJ**: Detecção automática do tipo de documento com indicador visual.
- **Alerta de Inadimplência / Atraso**:
  - Destaque automático quando houver títulos vencidos com contagem exata de dias em atraso.
  - Mensagem de situação regularizada quando não houver pendências.
- **Resumo da Carteira (Cards Interativos)**:
  - Total de boletos, pagos, a vencer e vencidos com percentuais e valores totais somados em BRL.
  - Clique em qualquer card para filtrar a listagem instantaneamente.
- **Busca e Filtros Avançados**:
  - Busca em tempo real por descrição, banco, número do título ou valor.
  - Filtros por abas com badges de contagem (`Todos`, `Pagos`, `A Vencer`, `Vencidos`).
  - Ordenação por data recente, vencimento próximo, maior valor e menor valor.
- **Ficha de Compensação Padrão FEBRABAN**:
  - Modal com visual fiel de boleto bancário, código de barras vetorial SVG, dados do beneficiário/sacado e opção de **Imprimir**.
- **Cópia em 1 Clique da Linha Digitável**:
  - Botão com feedback visual imediato ("Copiado!") para agilizar o pagamento no Internet Banking.
- **Design 100% Responsivo**:
  - Layout otimizado para celulares (cards verticais com ações rápidas), tablets e monitores widescreen.

---

## 🛠️ Como Executar o Projeto Localmente

```bash
# 1. Instalar dependências
npm install

# 2. Iniciar servidor de desenvolvimento
npm run dev

# 3. Gerar build de produção
npm run build
```

Acesse a aplicação em `http://localhost:5173`.
