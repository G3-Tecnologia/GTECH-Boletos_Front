# ==============================================================================
# Multi-stage Dockerfile para o frontend React (boletos-financeiro)
# ==============================================================================

# ------------------------------------------------------------------------------
# Stage 1: Build da SPA com Node 20
# ------------------------------------------------------------------------------
FROM node:20-alpine AS builder
WORKDIR /app

# Copia arquivos de dependência e instala de forma determinística
COPY package*.json ./
RUN npm ci

# Copia o código-fonte
COPY . .

# Permite injetar a URL base da API durante o build (padrão relativo para proxy Nginx)
ARG VITE_API_URL=/api/v1
ENV VITE_API_URL=$VITE_API_URL

# Executa o build de produção (Vite gera a pasta dist/)
RUN npm run build

# ------------------------------------------------------------------------------
# Stage 2: Servidor Nginx Alpine de alta performance
# ------------------------------------------------------------------------------
FROM nginx:alpine
WORKDIR /usr/share/nginx/html

# Remove arquivos padrões do Nginx
RUN rm -rf ./*

# Copia o build estático gerado no estágio anterior
COPY --from=builder /app/dist .

# Copia a configuração personalizada do Nginx (SPA + Proxy Reverso)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Porta HTTP pública
EXPOSE 80

# Verificação de saúde do servidor web
HEALTHCHECK --interval=20s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:80/ || exit 1

# Inicialização do Nginx em primeiro plano
CMD ["nginx", "-g", "daemon off;"]

