import { execSync } from 'node:child_process';
import { TEST_DATABASE_URL } from './test-database-url';

// Roda uma vez antes dos testes E2E: aplica as migrações no banco de teste
// (o Prisma cria o banco se ele ainda não existir).
export default function setup() {
    execSync('npx prisma migrate deploy', {
        stdio: 'inherit',
        env: { ...process.env, DATABASE_URL: TEST_DATABASE_URL },
    });
}
