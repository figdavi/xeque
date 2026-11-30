import bcrypt from 'bcryptjs';
import { IPasswordHasher } from '@application/ports/password-hasher';

// bcrypt já gera e embute um salt aleatório em cada hash.
// Custo 10 = 2^10 rodadas: lento o bastante para atrapalhar força bruta.
const COST = 10;

export class BcryptPasswordHasher implements IPasswordHasher {
    hash(password: string): Promise<string> {
        return bcrypt.hash(password, COST);
    }

    compare(password: string, hash: string): Promise<boolean> {
        return bcrypt.compare(password, hash);
    }
}
