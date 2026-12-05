// Contrato para gerar e conferir hashes de senha. Os casos de uso não
// sabem qual algoritmo é usado; a implementação (bcrypt) fica em
// infrastructure/providers.
export interface IPasswordHasher {
    hash(password: string): Promise<string>;
    compare(password: string, hash: string): Promise<boolean>;
}
