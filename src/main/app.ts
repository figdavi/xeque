import { env } from '@main/config/env';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { authRoutes } from '@infrastructure/http/routes/auth.routes';
import { meRoutes } from '@infrastructure/http/routes/me.routes';
import { studentRoutes } from '@infrastructure/http/routes/student.routes';
import { openingRoutes } from '@infrastructure/http/routes/opening.routes';
import { explorerRoutes } from '@infrastructure/http/routes/explorer.routes';
import { repertoireRoutes } from '@infrastructure/http/routes/repertoire.routes';
import { repertoireLineRoutes } from '@infrastructure/http/routes/repertoire-line.routes';
import { errorHandler } from '@infrastructure/http/middlewares/error-handler';
import { apiRateLimit } from '@infrastructure/http/middlewares/rate-limit';
import { authorize } from '@infrastructure/http/middlewares/authorize';
import { authenticate } from '@main/factories/authenticate.factory';
import { openApiDocument } from '@infrastructure/http/docs/openapi';
import { prisma } from '@main/factories/repositories';

// Monta a aplicação Express sem abrir porta. Quem chama listen() é o
// server.ts; os testes E2E (Supertest) importam este app direto.
export const app = express();

// Atrás de um proxy (Render), o IP real do cliente vem no X-Forwarded-For
app.set('trust proxy', env.TRUST_PROXY);

// --- Hardening (OWASP) ---
// Helmet: headers de segurança (CSP, X-Content-Type-Options, HSTS...)
// e remove o X-Powered-By, que revelaria que o servidor é Express
app.use(helmet());
// CORS: só as origens do .env podem chamar a API a partir do navegador
app.use(cors({ origin: env.CORS_ORIGINS }));
// Corpo JSON limitado a 10 kB: evita requisições gigantes
app.use(express.json({ limit: '10kb' }));
app.use('/api', apiRateLimit);

app.get('/', (req, res) => {
    return res.json({
        message: 'Bem-vindo à API Xeque!',
        docs: '/api/docs',
    });
});

// Health check (usado pelo Docker e pelo Render): a API está de pé e
// consegue falar com o banco?
app.get('/health', async (req, res) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return res.json({ status: 'ok', database: 'ok' });
    } catch {
        return res.status(503).json({ status: 'error', database: 'down' });
    }
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));

// Públicas
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/openings', openingRoutes);
app.use('/api/v1/explorer', explorerRoutes);

// Do estudante logado (exigem token; ver me.routes.ts)
app.use('/api/v1/me', meRoutes);

// Gestão de qualquer estudante: só ADMIN (RBAC)
const adminOnly = [authenticate, authorize('ADMIN')];
app.use(
    '/api/v1/students/:studentId/repertoires/:repertoireId/lines',
    adminOnly,
    repertoireLineRoutes,
);
app.use('/api/v1/students/:studentId/repertoires', adminOnly, repertoireRoutes);
app.use('/api/v1/students', adminOnly, studentRoutes);

app.use(errorHandler);
