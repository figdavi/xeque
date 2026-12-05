# Build em múltiplos estágios: as ferramentas de build (TypeScript, tsc-alias,
# Vitest...) ficam nos estágios intermediários e não vão para a imagem final.

# --- 0. base: Node + openssl ---
# o schema engine do Prisma (usado no migrate) precisa do openssl, e o
# Prisma escolhe qual binário baixar conforme a versão instalada
FROM node:22-slim AS base
WORKDIR /app
RUN apt-get update -y && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*

# --- 1. deps: todas as dependências + client do Prisma gerado ---
FROM base AS deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
# o postinstall roda "prisma generate"
RUN npm ci

# --- 2. build: compila o TypeScript para dist/ ---
FROM deps AS build
COPY tsconfig.json tsconfig.build.json ./
COPY src ./src
# o client gerado no estágio deps (src/.../prisma/generated) continua aqui:
# o COPY acrescenta arquivos, não apaga os que já existem
RUN npm run build

# --- 3. prod-deps: só as dependências de produção ---
# Os scripts de instalação continuam ligados: é neles que o Prisma baixa o
# schema engine, usado pelo "prisma migrate deploy" no início do container
FROM base AS prod-deps
COPY package.json package-lock.json prisma.config.ts ./
COPY prisma ./prisma
RUN npm ci --omit=dev && npm cache clean --force

# --- 4. runtime: imagem final, enxuta ---
FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=8000

COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json prisma.config.ts ./
COPY prisma ./prisma

# não roda como root
USER node
EXPOSE 8000

# a imagem slim não tem curl; o fetch do Node resolve
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD node -e "fetch('http://localhost:'+(process.env.PORT||8000)+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# aplica as migrações pendentes e sobe a API
CMD ["npm", "start"]
