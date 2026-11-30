import { Role } from '@domain/entities/student';

// O que vai dentro do access token (JWT)
export interface AccessTokenPayload {
    studentId: string;
    role: Role;
}

// Contrato para emitir e validar access tokens. A implementação (JWT)
// fica em infrastructure/providers.
export interface ITokenService {
    readonly accessTokenTtlSeconds: number;
    signAccessToken(payload: AccessTokenPayload): string;
    // lança UnauthorizedError se o token for inválido ou estiver expirado
    verifyAccessToken(token: string): AccessTokenPayload;
}
