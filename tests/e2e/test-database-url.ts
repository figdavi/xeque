// Banco só dos testes E2E: as tabelas são apagadas a cada teste, então
// nunca aponte isto para o banco de desenvolvimento. No CI vem do workflow.
export const TEST_DATABASE_URL =
    process.env.TEST_DATABASE_URL ??
    'postgresql://xeque:xeque@localhost:5432/xeque_test';
