import request from 'supertest';
import { app } from '@main/app';
import { prisma } from '@main/factories/repositories';

export const api = () => request(app);

// Limpa os dados entre os testes (o catálogo de aberturas fica)
export async function resetDatabase() {
    await prisma.$executeRawUnsafe(
        'TRUNCATE TABLE repertoire_lines, repertoires, refresh_tokens, students CASCADE',
    );
}

// Duas aberturas sintéticas, suficientes para os testes de linhas
export async function seedOpenings() {
    await prisma.opening.deleteMany();
    await prisma.opening.createMany({
        data: [
            {
                eco: 'B20',
                name: 'Sicilian Defense',
                pgn: '1. e4 c5',
                uci: 'e2e4 c7c5',
            },
            {
                eco: 'C20',
                name: "King's Pawn Game",
                pgn: '1. e4 e5',
                uci: 'e2e4 e7e5',
            },
        ],
    });
}

let counter = 0;

// Cadastra e faz login de um estudante novo; devolve o access token
export async function registerAndLogin(overrides: { email?: string } = {}) {
    counter += 1;
    const credentials = {
        name: 'Estudante Teste',
        email: overrides.email ?? `estudante${counter}@example.com`,
        lichessUser: `estudante_${counter}`,
        password: 'senha-forte-123',
    };

    await api().post('/api/v1/auth/register').send(credentials).expect(201);
    const login = await api()
        .post('/api/v1/auth/login')
        .send({ email: credentials.email, password: credentials.password })
        .expect(200);

    return {
        ...credentials,
        studentId: login.body.data.student.id as string,
        accessToken: login.body.data.accessToken as string,
        refreshToken: login.body.data.refreshToken as string,
    };
}

export { prisma };
