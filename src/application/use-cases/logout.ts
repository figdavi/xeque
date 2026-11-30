import { hashRefreshToken } from '@application/helpers/auth-tokens';
import { IRefreshTokenRepository } from '@domain/repositories/refresh-token.repository';

// Revoga o refresh token. O access token continua válido até expirar
// (é curto), mas não pode mais ser renovado.
export class LogoutUseCase {
    constructor(private refreshTokenRepository: IRefreshTokenRepository) {}

    async execute(refreshToken: string): Promise<void> {
        const stored = await this.refreshTokenRepository.findByHash(
            hashRefreshToken(refreshToken),
        );
        if (stored) {
            await this.refreshTokenRepository.delete(stored.id);
        }
    }
}
