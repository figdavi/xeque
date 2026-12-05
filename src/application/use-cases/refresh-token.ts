import {
    AuthTokens,
    hashRefreshToken,
    issueTokens,
} from '@application/helpers/auth-tokens';
import { ITokenService } from '@application/ports/token-service';
import { UnauthorizedError } from '@domain/errors/app.error';
import { IRefreshTokenRepository } from '@domain/repositories/refresh-token.repository';
import { IStudentRepository } from '@domain/repositories/student.repository';

// Troca um refresh token válido por um par novo (rotação): o token usado é
// apagado, então cada refresh token só funciona uma vez.
export class RefreshTokenUseCase {
    constructor(
        private studentRepository: IStudentRepository,
        private tokenService: ITokenService,
        private refreshTokenRepository: IRefreshTokenRepository,
        private refreshTokenTtlDays: number,
    ) {}

    async execute(refreshToken: string): Promise<AuthTokens> {
        const stored = await this.refreshTokenRepository.findByHash(
            hashRefreshToken(refreshToken),
        );
        if (!stored) {
            throw new UnauthorizedError('Refresh token inválido.');
        }

        await this.refreshTokenRepository.delete(stored.id);

        if (stored.expiresAt.getTime() < Date.now()) {
            throw new UnauthorizedError(
                'Refresh token expirado. Faça login novamente.',
            );
        }

        const student = await this.studentRepository.findById(stored.studentId);
        if (!student) {
            throw new UnauthorizedError('Refresh token inválido.');
        }

        return issueTokens(
            student,
            this.tokenService,
            this.refreshTokenRepository,
            this.refreshTokenTtlDays,
        );
    }
}
