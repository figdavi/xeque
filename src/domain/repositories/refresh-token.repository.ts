import { RefreshToken } from '@domain/entities/refresh-token';

export interface IRefreshTokenRepository {
    create(token: RefreshToken): Promise<void>;
    findByHash(tokenHash: string): Promise<RefreshToken | null>;
    delete(id: string): Promise<void>;
    // revoga todas as sessões do estudante (ex.: ao mudar o perfil)
    deleteByStudent(studentId: string): Promise<void>;
}
