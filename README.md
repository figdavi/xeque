# Xeque

API REST para estudo de aberturas de xadrez, feita com Express 5, TypeScript, Prisma e PostgreSQL e organizada em **Clean Architecture**.

Estudantes montam **repertórios** nomeados, como "Pretas - principal", com as **linhas** de abertura que pretendem jogar. Cada linha é validada lance a lance, ligada ao catálogo oficial de aberturas do Lichess e pode ser comparada com dados reais:

- estatísticas da posição no Opening Explorer do Lichess, ou seja, o que se joga a partir dali e quem vence mais;
- o placar do próprio estudante nas partidas que ele já jogou no Lichess com aquela linha.

A API não simula partidas: ela é um caderno de estudo. As partidas continuam acontecendo no Lichess.

Cada estudante tem login próprio (JWT + refresh token) e só acessa os próprios repertórios. A gestão de estudantes e a troca de perfis ficam restritas ao perfil `ADMIN` (RBAC).

## Arquitetura

```
.
├── docker-compose.yml            # PostgreSQL 17 para desenvolvimento
├── prisma.config.ts              # configuração do Prisma 7 (lê DATABASE_URL)
├── prisma/
│   ├── schema.prisma             # modelos: Student, Opening, Repertoire, RepertoireLine, RefreshToken
│   └── migrations/               # histórico de migrações SQL
└── src/
    ├── domain/                   # núcleo: não conhece Express, Prisma nem HTTP
    │   ├── chess/
    │   │   └── line.ts           # parse e validação de lances (SAN -> UCI, posições)
    │   ├── entities/             # Student (com Role), Opening, Repertoire, RepertoireLine, RefreshToken
    │   ├── errors/
    │   │   └── app.error.ts      # AppError e subclasses (Unauthorized, Forbidden, NotFound, ...)
    │   ├── gateways/
    │   │   └── lichess.gateway.ts        # interface ILichessGateway
    │   ├── repositories/         # interfaces I*Repository
    │   └── services/
    │       └── repertoire-consistency.ts # regra "uma resposta por posição"
    │
    ├── application/              # casos de uso
    │   ├── helpers/
    │   │   ├── ownership.ts      # garante que repertório/linha pertencem ao "pai" da URL
    │   │   └── auth-tokens.ts    # emite o par access token + refresh token
    │   ├── ports/                # interfaces IPasswordHasher e ITokenService
    │   └── use-cases/            # uma classe por ação (register-student, login, add-repertoire-line, ...)
    │
    ├── infrastructure/           # detalhes externos
    │   ├── database/
    │   │   ├── prisma/
    │   │   │   ├── client.ts     # cria o PrismaClient (adapter pg)
    │   │   │   └── generated/    # Prisma Client gerado (não versionado)
    │   │   ├── prisma-*.repository.ts     # implementações com PostgreSQL
    │   │   └── in-memory-*.repository.ts  # implementações em memória (Entrega 1, testes)
    │   ├── providers/
    │   │   ├── lichess.gateway.ts         # cliente HTTP do Lichess (fetch)
    │   │   ├── cached-lichess.gateway.ts  # decorator de cache
    │   │   ├── bcrypt-password-hasher.ts  # hash de senhas (bcrypt)
    │   │   └── jwt-token-service.ts       # emite e valida JWT (HS256)
    │   └── http/
    │       ├── controllers/      # traduzem HTTP <-> use cases
    │       ├── dtos/
    │       │   └── student.dto.ts    # serialização: o hash da senha nunca vai para o JSON
    │       ├── routes/           # routers do Express (auth, me, students, ...)
    │       ├── middlewares/
    │       │   ├── validate.ts       # validação Zod de params, body e query
    │       │   ├── authenticate.ts   # exige Authorization: Bearer <token>
    │       │   ├── authorize.ts      # RBAC: authorize('ADMIN')
    │       │   ├── rate-limit.ts     # limite geral e limite rígido no login
    │       │   └── error-handler.ts  # erro do domínio -> status HTTP
    │       ├── validation/
    │       │   └── schemas.ts    # schemas Zod de todas as requisições
    │       └── docs/
    │           └── openapi.ts    # especificação OpenAPI 3.0 (Swagger)
    │
    └── main/                     # composition root
        ├── config/
        │   └── env.ts            # lê e valida as variáveis de ambiente (Zod) no startup
        ├── factories/
        │   ├── repositories.ts   # instâncias compartilhadas (Prisma, gateway, bcrypt, JWT)
        │   ├── authenticate.factory.ts
        │   └── make-*-controller.factory.ts
        ├── scripts/
        │   ├── sync-openings.ts  # importa o catálogo do Lichess
        │   └── promote-admin.ts  # cria o primeiro ADMIN
        └── server.ts             # ponto de entrada (Helmet, CORS, rate limit, rotas)
```

---

## Setup e execução

### Requisitos

- Node.js 20.12 ou superior (testado com Node 25)
- Docker com Docker Compose
- Um token pessoal do Lichess, usado para o Opening Explorer

### 1. Instalar as dependências

```bash
npm install
```

O `postinstall` já gera o Prisma Client.

### 2. Configurar o ambiente

```bash
cp .env.example .env
```

Preencha o `.env`:

| Variável | Descrição |
|---|---|
| `DATABASE_URL` | URL do PostgreSQL. O valor do `.env.example` já aponta para o banco do `docker-compose.yml` |
| `LICHESS_TOKEN` | Token pessoal do Lichess. Gere em <https://lichess.org/account/oauth/token>; não precisa marcar nenhum escopo |
| `JWT_SECRET` | Chave que assina os JWT, com no mínimo 32 caracteres. Gere com `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"` |
| `ACCESS_TOKEN_TTL_MINUTES` | Opcional; validade do access token, padrão `15` |
| `REFRESH_TOKEN_TTL_DAYS` | Opcional; validade do refresh token, padrão `7` |
| `CORS_ORIGINS` | Opcional; origens permitidas no navegador, separadas por vírgula. Padrão `http://localhost:3000` |
| `PORT` | Opcional; padrão `8000` |

As variáveis são validadas com Zod na subida do servidor: se faltar alguma ou o `JWT_SECRET` for curto demais, a API nem sobe e mostra o problema.

O token é **da aplicação**: os estudantes não precisam fornecer token. Nunca faça commit do `.env`.

### 3. Subir o banco e criar as tabelas

```bash
npm run db:up        # docker compose up -d
npm run db:migrate   # prisma migrate dev
```

### 4. Importar o catálogo de aberturas

```bash
npm run openings:sync
```

### 5. Rodar a API

```bash
npm run dev
```

- API: <http://localhost:8000/api/v1>
- Documentação interativa (Swagger): <http://localhost:8000/api/docs>

### 6. Criar o primeiro ADMIN

Pela API, só um ADMIN muda perfis. O primeiro é promovido pela linha de comando, depois de se cadastrar em `POST /auth/register`:

```bash
npm run admin:promote -- admin@example.com
```

### Dados de exemplo (opcional)

O `prisma/seed.sql` cria uma estudante e um ADMIN fictícios, com repertórios e linhas. Rode depois das migrações e do `openings:sync`:

```bash
docker exec -i xeque-postgres psql -U xeque -d xeque -v ON_ERROR_STOP=1 < prisma/seed.sql
```

| Conta | Senha | Perfil |
|---|---|---|
| `ana@example.com` | `xeque-demo-123` | `STUDENT` |
| `admin@example.com` | `xeque-admin-123` | `ADMIN` |

As senhas valem só para desenvolvimento local.

### Scripts

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor com recarga automática (tsx watch) |
| `npm run build` | Compila com `tsc` |
| `npm run lint` | ESLint + Prettier |
| `npm run db:up` | Sobe o PostgreSQL no Docker |
| `npm run db:migrate` | Aplica as migrações do Prisma |
| `npm run prisma:generate` | Gera o Prisma Client |
| `npm run openings:sync` | Importa ou atualiza o catálogo de aberturas |
| `npm run admin:promote -- <email>` | Promove um estudante cadastrado a ADMIN |

---

## Endpoints

Base: `/api/v1`. Todas as entradas são validadas com Zod.

Lances são escritos em **SAN** separados por espaço, com ou sem numeração: `e4 c5 Nf3` ou `1. e4 c5 2. Nf3`. Nas URLs, o espaço vira `%20`.

### Autenticação (públicas)

| Método | Caminho | Descrição | Sucesso |
|---|---|---|---|
| `POST` | `/auth/register` | Cadastra estudante com perfil `STUDENT`. A senha vira hash bcrypt; confere no Lichess se o `lichessUser` existe | `201` |
| `POST` | `/auth/login` | Devolve `accessToken` (JWT, 15 min) e `refreshToken` (7 dias) | `200` |
| `POST` | `/auth/refresh` | Troca o refresh token por um par novo; o antigo deixa de valer (rotação) | `200` |
| `POST` | `/auth/logout` | Revoga o refresh token | `204` |

```json
POST /auth/register
{ "name": "Ana Teste", "email": "ana@example.com", "lichessUser": "ana_teste", "password": "senha-forte-123" }
```

```json
POST /auth/login  ->  200
{
  "message": "Login realizado com sucesso!",
  "data": {
    "tokenType": "Bearer",
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "CqZl3kJbYIlgpsI1...",
    "expiresIn": 900,
    "student": { "id": "...", "name": "Ana Teste", "email": "ana@example.com", "lichessUser": "ana_teste", "role": "STUDENT" }
  }
}
```

As demais rotas protegidas exigem o header `Authorization: Bearer <accessToken>`. No Swagger, use o botão **Authorize**.

### Eu (estudante logado)

O estudante é sempre quem está no token: não há `:studentId` na URL, então ninguém acessa repertórios de outra pessoa trocando o id. Repertório ou linha de outro estudante responde `404`.

| Método | Caminho | Descrição | Sucesso |
|---|---|---|---|
| `GET` | `/me` | Meus dados, com `ratings` (blitz, rapid, classical) do Lichess | `200` |
| `GET` / `POST` | `/me/repertoires` | Lista / cria meus repertórios | `200` / `201` |
| `GET` / `PUT` / `DELETE` | `/me/repertoires/:repertoireId` | Detalhe com linhas / renomeia / remove | `200` / `200` / `204` |
| `POST` | `/me/repertoires/:repertoireId/lines` | Adiciona linha (valida lances e aplica a regra de negócio) | `201` |
| `PUT` / `DELETE` | `/me/repertoires/:repertoireId/lines/:lineId` | Atualiza as anotações / remove a linha | `200` / `204` |
| `GET` | `/me/repertoires/:repertoireId/lines/:lineId/stats` | Meu placar nessa linha, no Lichess | `200` |

Se o Lichess estiver fora do ar, `GET /me` responde normalmente, com `ratings: null`.

### Estudantes (só ADMIN)

| Método | Caminho | Descrição | Sucesso |
|---|---|---|---|
| `GET` | `/students` | Lista estudantes | `200` |
| `GET` | `/students/:id` | Detalhe com `ratings` do Lichess | `200` |
| `PUT` | `/students/:id` | Atualiza; campos omitidos são mantidos | `200` |
| `PATCH` | `/students/:id/role` | Muda o perfil (`STUDENT` ou `ADMIN`). Revoga os refresh tokens do estudante, que precisa logar de novo. Um ADMIN não pode mudar o próprio perfil | `200` |
| `DELETE` | `/students/:id` | Remove o estudante e, em cascata, seus repertórios | `204` |

```json
PATCH /students/:id/role
{ "role": "ADMIN" }
```

### Catálogo de aberturas (somente leitura)

| Método | Caminho | Descrição | Sucesso |
|---|---|---|---|
| `GET` | `/openings` | Busca paginada no catálogo | `200` |
| `GET` | `/openings/:id` | Detalhe da abertura | `200` |

Filtros de `GET /openings`, todos opcionais:

| Query | Exemplo | Descrição |
|---|---|---|
| `name` | `najdorf` | trecho do nome, sem diferenciar maiúsculas |
| `eco` | `B90` | código ECO exato |
| `moves` | `e4 c5 Nf3` | aberturas que começam com esses lances |
| `limit` / `offset` | `20` / `0` | paginação (`limit` de 1 a 100) |

### Explorer (Lichess ao vivo)

| Método | Caminho | Descrição | Sucesso |
|---|---|---|---|
| `GET` | `/explorer?moves=e4 c5` | Nome e ECO da posição, total de partidas (vitórias de brancas, empates, vitórias de pretas) e os lances mais jogados | `200` |

Sem `moves`, retorna a posição inicial.

### Repertórios e linhas de qualquer estudante (só ADMIN)

As mesmas operações de `/me/repertoires/...` existem em `/students/:studentId/repertoires/...`, para o ADMIN gerenciar os repertórios de qualquer estudante.

### Regras dos repertórios e linhas

O nome do repertório é único por estudante, e a cor não muda depois de criado.

```json
POST /me/repertoires/:repertoireId/lines
{ "moves": "e4 c5 Nf3 d6", "notes": "Contra 3.Bb5+ jogar 3...Bd7" }
```

```json
201
{
  "message": "Linha adicionada ao repertório com sucesso!",
  "data": {
    "id": "...",
    "moves": ["e4", "c5", "Nf3", "d6"],
    "pgn": "1. e4 c5 2. Nf3 d6",
    "notes": "Contra 3.Bb5+ jogar 3...Bd7",
    "opening": { "id": "...", "eco": "B50", "name": "Sicilian Defense: Modern Variations" }
  }
}
```

O campo `opening` é a abertura **mais específica** do catálogo cujos lances são prefixo da linha.

No placar (`/stats`), `partial: true` indica que o Lichess ainda estava indexando as partidas do jogador. Os números já são reais, mas podem crescer nas próximas consultas.

---

## Erros

Todos os erros seguem o mesmo formato:

```json
{ "status": "error", "statusCode": 422, "message": "..." }
```

| Status | Quando | Origem |
|---|---|---|
| `400` | Payload inválido (inclui `issues` com cada campo), JSON malformado ou lance ilegal | `ZodError`, `ValidationError` |
| `401` | Token ausente, inválido ou expirado; login ou refresh token inválido | `UnauthorizedError` |
| `403` | Autenticado, mas sem o perfil exigido (ex.: `STUDENT` em rota de ADMIN) | `ForbiddenError` |
| `404` | Recurso não existe ou não pertence ao "pai" da URL | `NotFoundError` |
| `409` | E-mail, nome de repertório ou linha duplicados | `ConflictError` |
| `422` | Regra de negócio violada (inclui `details`) ou usuário inexistente no Lichess | `BusinessRuleError` |
| `429` | Limite de requisições atingido (rate limit) | `express-rate-limit` |
| `502` | Lichess indisponível, limite de requisições atingido ou token inválido | `ExternalServiceError` |
| `500` | Erro inesperado (detalhes só no log do servidor) | qualquer outro |

Exemplo de conflito da regra de negócio:

```json
{
  "status": "error",
  "statusCode": 422,
  "message": "Conflito com a linha \"1. e4 c5\": após 1. e4, este repertório já responde c5, e a nova linha responde e5. Para estudar as duas respostas, use outro repertório.",
  "details": {
    "conflictingLineId": "...",
    "position": "1. e4",
    "existingMove": "c5",
    "newMove": "e5"
  }
}
```