import { Request, Response } from 'express';
import rateLimit from 'express-rate-limit';

const MINUTE = 60 * 1000;

// Resposta no mesmo formato dos outros erros da API
function tooManyRequests(req: Request, res: Response) {
    return res.status(429).json({
        status: 'error',
        statusCode: 429,
        message: 'Muitas requisições. Tente novamente em alguns minutos.',
    });
}

// Limite geral por IP, para toda a API
export const apiRateLimit = rateLimit({
    windowMs: 15 * MINUTE,
    limit: 300,
    standardHeaders: 'draft-8', // envia o header RateLimit com o que resta
    legacyHeaders: false,
    handler: tooManyRequests,
});

// Limite rígido nas rotas de autenticação: impede testar milhares de
// senhas (força bruta) ou criar contas em massa a partir do mesmo IP
export const authRateLimit = rateLimit({
    windowMs: 15 * MINUTE,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: tooManyRequests,
});
