import { createHash, randomBytes } from 'node:crypto';
import { ITokenService } from '@application/ports/token-service';
import { Student } from '@domain/entities/student';
import { IRefreshTokenRepository } from '@domain/repositories/refresh-token.repository';

const DAY = 24 * 60 * 60 * 1000;

export interface AuthTokens {
    accessToken: string; // JWT curto, vai no header Authorization: Bearer
    refreshToken: string; // valor aleatório longo, só serve para /auth/refresh
    expiresIn: number; // validade do access token, em segundos
}

// O refresh token não é um JWT: é um valor aleatório. No banco vai só o
// SHA-256 dele (como uma senha), então um vazamento do banco não expõe tokens.
export function hashRefreshToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
}

// Usado no login e no refresh: gera o par de tokens e registra o refresh token
export async function issueTokens(
    student: Student,
    tokenService: ITokenService,
    refreshTokenRepository: IRefreshTokenRepository,
    refreshTokenTtlDays: number,
): Promise<AuthTokens> {
    const accessToken = tokenService.signAccessToken({
        studentId: student.id,
        role: student.role,
    });

    const refreshToken = randomBytes(48).toString('base64url');
    await refreshTokenRepository.create({
        id: crypto.randomUUID(),
        studentId: student.id,
        tokenHash: hashRefreshToken(refreshToken),
        expiresAt: new Date(Date.now() + refreshTokenTtlDays * DAY),
    });

    return {
        accessToken,
        refreshToken,
        expiresIn: tokenService.accessTokenTtlSeconds,
    };
}
