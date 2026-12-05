import jwt from 'jsonwebtoken';
import {
    AccessTokenPayload,
    ITokenService,
} from '@application/ports/token-service';
import { ROLES, Role } from '@domain/entities/student';
import { UnauthorizedError } from '@domain/errors/app.error';

// Access token = JWT assinado com HS256. Conteúdo: sub (id do estudante),
// role e exp (expiração). Ele é só assinado, não criptografado: não coloque
// dados sensíveis aqui.
export class JwtTokenService implements ITokenService {
    readonly accessTokenTtlSeconds: number;

    constructor(
        private secret: string,
        accessTokenTtlMinutes: number,
    ) {
        this.accessTokenTtlSeconds = accessTokenTtlMinutes * 60;
    }

    signAccessToken(payload: AccessTokenPayload): string {
        return jwt.sign({ role: payload.role }, this.secret, {
            algorithm: 'HS256',
            subject: payload.studentId,
            expiresIn: this.accessTokenTtlSeconds,
        });
    }

    verifyAccessToken(token: string): AccessTokenPayload {
        let decoded: string | jwt.JwtPayload;
        try {
            // fixar o algoritmo impede tokens com "alg: none" ou outro algoritmo
            decoded = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
        } catch (error) {
            if (error instanceof jwt.TokenExpiredError) {
                throw new UnauthorizedError(
                    'Token expirado. Use o refresh token ou faça login.',
                );
            }
            throw new UnauthorizedError('Token inválido.');
        }

        if (
            typeof decoded === 'string' ||
            !decoded.sub ||
            !ROLES.includes(decoded.role)
        ) {
            throw new UnauthorizedError('Token inválido.');
        }

        return { studentId: decoded.sub, role: decoded.role as Role };
    }
}
