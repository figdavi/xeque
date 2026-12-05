import { NextFunction, Request, Response } from 'express';
import { Role } from '@domain/entities/student';
import { ForbiddenError } from '@domain/errors/app.error';
import { getAuth } from '@infrastructure/http/middlewares/authenticate';

// RBAC: deixa passar só quem tem um dos perfis informados.
// Uso: authorize('ADMIN'). Precisa vir depois do authenticate.
export function authorize(...roles: Role[]) {
    return (req: Request, res: Response, next: NextFunction) => {
        const { role } = getAuth(res);
        if (!roles.includes(role)) {
            throw new ForbiddenError(
                `Acesso negado: esta rota exige o perfil ${roles.join(' ou ')}.`,
            );
        }
        next();
    };
}
