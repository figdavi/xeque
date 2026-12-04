import { defineConfig } from 'vitest/config';
import path from 'node:path';
import { TEST_DATABASE_URL } from './tests/e2e/test-database-url';

// Os mesmos aliases do tsconfig.json, escritos à mão para o Vitest
const alias = {
    '@domain': path.resolve(__dirname, 'src/domain'),
    '@application': path.resolve(__dirname, 'src/application'),
    '@infrastructure': path.resolve(__dirname, 'src/infrastructure'),
    '@main': path.resolve(__dirname, 'src/main'),
};

export default defineConfig({
    resolve: { alias },
    test: {
        projects: [
            {
                // Casos de uso isolados, com repositórios in-memory: sem banco
                resolve: { alias },
                test: {
                    name: 'unit',
                    include: ['tests/unit/**/*.test.ts'],
                },
            },
            {
                // Rotas HTTP de verdade (Supertest) contra um Postgres real
                resolve: { alias },
                test: {
                    name: 'e2e',
                    include: ['tests/e2e/**/*.test.ts'],
                    globalSetup: ['tests/e2e/global-setup.ts'],
                    // os arquivos usam o mesmo banco: um de cada vez
                    fileParallelism: false,
                    env: {
                        NODE_ENV: 'test',
                        DATABASE_URL: TEST_DATABASE_URL,
                        JWT_SECRET:
                            'chave-de-teste-com-mais-de-32-caracteres!!',
                        LICHESS_TOKEN: 'token-falso-de-teste',
                    },
                },
            },
        ],
    },
});
