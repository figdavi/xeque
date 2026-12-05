import './mock-lichess';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { api, prisma, registerAndLogin, resetDatabase } from './helpers';
import { UNKNOWN_LICHESS_USER } from '../fakes/fake-lichess.gateway';

const newStudent = {
    name: 'Bia Teste',
    email: 'bia@example.com',
    lichessUser: 'bia_teste',
    password: 'senha-forte-123',
};

beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

describe('POST /api/v1/auth/register', () => {
    it('cadastra e não devolve a senha nem o hash', async () => {
        const res = await api()
            .post('/api/v1/auth/register')
            .send(newStudent)
            .expect(201);

        expect(res.body.data).toMatchObject({
            name: 'Bia Teste',
            email: 'bia@example.com',
            role: 'STUDENT',
        });
        expect(res.body.data).not.toHaveProperty('password');
        expect(res.body.data).not.toHaveProperty('passwordHash');

        // no banco fica só o hash bcrypt
        const stored = await prisma.student.findUniqueOrThrow({
            where: { email: newStudent.email },
        });
        expect(stored.passwordHash).toMatch(/^\$2[aby]\$10\$/);
    });

    it('recusa senha curta (400)', async () => {
        await api()
            .post('/api/v1/auth/register')
            .send({ ...newStudent, password: '123' })
            .expect(400);
    });

    it('recusa e-mail duplicado (409)', async () => {
        await api().post('/api/v1/auth/register').send(newStudent).expect(201);
        await api().post('/api/v1/auth/register').send(newStudent).expect(409);
    });

    it('recusa usuário inexistente no Lichess (422)', async () => {
        await api()
            .post('/api/v1/auth/register')
            .send({ ...newStudent, lichessUser: UNKNOWN_LICHESS_USER })
            .expect(422);
    });
});

describe('POST /api/v1/auth/login', () => {
    it('devolve access token (Bearer) e refresh token', async () => {
        await api().post('/api/v1/auth/register').send(newStudent).expect(201);

        const res = await api()
            .post('/api/v1/auth/login')
            .send({ email: newStudent.email, password: newStudent.password })
            .expect(200);

        expect(res.body.data.tokenType).toBe('Bearer');
        expect(res.body.data.accessToken).toEqual(expect.any(String));
        expect(res.body.data.refreshToken).toEqual(expect.any(String));
        expect(res.body.data.student).not.toHaveProperty('passwordHash');
    });

    it('recusa senha errada (401)', async () => {
        await api().post('/api/v1/auth/register').send(newStudent).expect(201);

        const res = await api()
            .post('/api/v1/auth/login')
            .send({ email: newStudent.email, password: 'senha-errada' })
            .expect(401);
        expect(res.body.message).toBe('E-mail ou senha inválidos.');
    });
});

describe('refresh e logout', () => {
    it('o refresh token só pode ser usado uma vez', async () => {
        const { refreshToken } = await registerAndLogin();

        await api()
            .post('/api/v1/auth/refresh')
            .send({ refreshToken })
            .expect(200);
        await api()
            .post('/api/v1/auth/refresh')
            .send({ refreshToken })
            .expect(401);
    });

    it('depois do logout o refresh token não vale mais', async () => {
        const { refreshToken } = await registerAndLogin();

        await api()
            .post('/api/v1/auth/logout')
            .send({ refreshToken })
            .expect(204);
        await api()
            .post('/api/v1/auth/refresh')
            .send({ refreshToken })
            .expect(401);
    });
});
