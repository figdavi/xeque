import { RefreshToken } from '@domain/entities/refresh-token';
import { IRefreshTokenRepository } from '@domain/repositories/refresh-token.repository';

export class InMemoryRefreshTokenRepository implements IRefreshTokenRepository {
    public items: RefreshToken[] = [];

    async create(token: RefreshToken): Promise<void> {
        this.items.push(token);
    }

    async findByHash(tokenHash: string): Promise<RefreshToken | null> {
        const token = this.items.find((item) => item.tokenHash === tokenHash);
        if (!token) return null;
        return token;
    }

    async delete(id: string): Promise<void> {
        this.items = this.items.filter((item) => item.id !== id);
    }

    async deleteByStudent(studentId: string): Promise<void> {
        this.items = this.items.filter((item) => item.studentId !== studentId);
    }
}
