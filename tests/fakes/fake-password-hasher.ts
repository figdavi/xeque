import { IPasswordHasher } from '@application/ports/password-hasher';

// Hasher previsível para os testes unitários (o bcrypt de verdade é
// exercitado nos testes E2E)
export class FakePasswordHasher implements IPasswordHasher {
    async hash(password: string): Promise<string> {
        return `hashed:${password}`;
    }

    async compare(password: string, hash: string): Promise<boolean> {
        return hash === `hashed:${password}`;
    }
}
