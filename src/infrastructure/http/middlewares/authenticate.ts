import { NextFunction, Request, Response } from 'express';
import {
    AccessTokenPayload,
    ITokenService,
} from '@application/ports/token-service';
import { UnauthorizedError } from '@domain/errors/app.error';

// Cria o middleware que exige "Authorization: Bearer <token>".
// Se o token for válido, guarda { studentId, role } em res.locals.auth;
// senão, lança UnauthorizedError e o errorHandler responde 401.
export function makeAuthenticate(tokenService: ITokenService) {
    return (req: Request, res: Response, next: NextFunction) => {
        const header = req.headers.authorization;
        if (!header || !header.startsWith('Bearer ')) {
            throw new UnauthorizedError(
                'Token ausente. Envie o header Authorization: Bearer <token>.',
            );
        }

        const token = header.slice('Bearer '.length).trim();
        res.locals.auth = tokenService.verifyAccessToken(token);
        next();
    };
}

// Lê o usuário autenticado (só funciona em rotas depois do authenticate)
export function getAuth(res: Response): AccessTokenPayload {
    const auth = res.locals.auth as AccessTokenPayload | undefined;
    if (!auth) {
        throw new UnauthorizedError('Rota exige autenticação.');
    }
    return auth;
}
