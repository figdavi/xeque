import { RefreshToken } from '@domain/entities/refresh-token';
import { IRefreshTokenRepository } from '@domain/repositories/refresh-token.repository';
import { PrismaClient } from './prisma/client';

export class PrismaRefreshTokenRepository implements IRefreshTokenRepository {
    constructor(private prisma: PrismaClient) {}

    async create(token: RefreshToken): Promise<void> {
        await this.prisma.refreshToken.create({
            data: {
                id: token.id,
                studentId: token.studentId,
                tokenHash: token.tokenHash,
                expiresAt: token.expiresAt,
            },
        });
    }

    async findByHash(tokenHash: string): Promise<RefreshToken | null> {
        const row = await this.prisma.refreshToken.findUnique({
            where: { tokenHash },
        });
        if (!row) return null;
        return {
            id: row.id,
            studentId: row.studentId,
            tokenHash: row.tokenHash,
            expiresAt: row.expiresAt,
        };
    }

    async delete(id: string): Promise<void> {
        // deleteMany não falha se o token já foi apagado (ex.: dois refresh ao mesmo tempo)
        await this.prisma.refreshToken.deleteMany({ where: { id } });
    }

    async deleteByStudent(studentId: string): Promise<void> {
        await this.prisma.refreshToken.deleteMany({ where: { studentId } });
    }
}
