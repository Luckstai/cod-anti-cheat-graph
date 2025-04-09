# Base oficial leve
FROM node:22.14.0-alpine

# Diretório de trabalho dentro do container
WORKDIR /app

# Copia apenas arquivos necessários para instalar dependências
COPY pnpm-lock.yaml package.json ./

# Instala o PNPM e dependências
RUN corepack enable && \
    corepack prepare pnpm@latest --activate && \
    pnpm install

# Copia todo o restante do projeto
COPY . .

# Compila o projeto
RUN pnpm build

# Expõe a porta (usa a PORT do .env ou 3000 por padrão)
ENV PORT=3000
EXPOSE ${PORT}

# Comando final
CMD ["node", "dist/main"]
