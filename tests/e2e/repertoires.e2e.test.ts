import './mock-lichess';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
    api,
    prisma,
    registerAndLogin,
    resetDatabase,
    seedOpenings,
} from './helpers';

// Equivalente ao "catch" e "list" do enunciado: o estudante logado cria um
// repertório, adiciona linhas (rota protegida, id vem do JWT) e lista.

beforeAll(async () => {
    await resetDatabase();
    await seedOpenings();
});
beforeEach(resetDatabase);
afterAll(() => prisma.$disconnect());

async function createRepertoire(token: string, color = 'black') {
    const res = await api()
        .post('/api/v1/me/repertoires')
        .set('Authorization', `Bearer ${token}`)
        .send({ name: 'Pretas – principal', color })
        .expect(201);
    return res.body.data.id as string;
}

function addLine(token: string, repertoireId: string, moves: string) {
    return api()
        .post(`/api/v1/me/repertoires/${repertoireId}/lines`)
        .set('Authorization', `Bearer ${token}`)
        .send({ moves });
}

describe('rotas protegidas', () => {
    it('sem token: 401', async () => {
        await api().get('/api/v1/me/repertoires').expect(401);
    });

    it('token adulterado: 401', async () => {
        const { accessToken } = await registerAndLogin();
        await api()
            .get('/api/v1/me')
            .set('Authorization', `Bearer ${accessToken}x`)
            .expect(401);
    });

    it('STUDENT não acessa rotas de ADMIN: 403', async () => {
        const { accessToken } = await registerAndLogin();
        await api()
            .get('/api/v1/students')
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(403);
    });
});

describe('POST /api/v1/me/repertoires/:id/lines', () => {
    it('adiciona a linha e identifica a abertura', async () => {
        const { accessToken } = await registerAndLogin();
        const repertoireId = await createRepertoire(accessToken);

        const res = await addLine(
            accessToken,
            repertoireId,
            '1. e4 c5 2. Nf3',
        ).expect(201);

        expect(res.body.data.moves).toEqual(['e4', 'c5', 'Nf3']);
        expect(res.body.data.opening).toMatchObject({
            eco: 'B20',
            name: 'Sicilian Defense',
        });
    });

    it('recusa uma segunda resposta para a mesma posição (422)', async () => {
        const { accessToken } = await registerAndLogin();
        const repertoireId = await createRepertoire(accessToken);
        await addLine(accessToken, repertoireId, 'e4 c5').expect(201);

        await addLine(accessToken, repertoireId, 'e4 e5').expect(422);
    });

    it('recusa lance ilegal (400)', async () => {
        const { accessToken } = await registerAndLogin();
        const repertoireId = await createRepertoire(accessToken);

        await addLine(accessToken, repertoireId, 'e4 e4').expect(400);
    });
});

describe('GET /api/v1/me/repertoires', () => {
    it('lista só os repertórios do estudante logado', async () => {
        const ana = await registerAndLogin();
        const bia = await registerAndLogin();
        await createRepertoire(ana.accessToken);
        await createRepertoire(bia.accessToken, 'white');

        const res = await api()
            .get('/api/v1/me/repertoires')
            .set('Authorization', `Bearer ${ana.accessToken}`)
            .expect(200);

        expect(res.body.data).toHaveLength(1);
        expect(res.body.data[0].color).toBe('black');
    });

    it('mostra as linhas no detalhe do repertório', async () => {
        const { accessToken } = await registerAndLogin();
        const repertoireId = await createRepertoire(accessToken);
        await addLine(accessToken, repertoireId, 'e4 c5').expect(201);
        await addLine(accessToken, repertoireId, 'd4 d5').expect(201);

        const res = await api()
            .get(`/api/v1/me/repertoires/${repertoireId}`)
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(200);

        expect(res.body.data.lines).toHaveLength(2);
    });
});

describe('DELETE /api/v1/me/repertoires/:id/lines/:lineId', () => {
    it('o dono apaga a linha (204)', async () => {
        const { accessToken } = await registerAndLogin();
        const repertoireId = await createRepertoire(accessToken);
        const line = await addLine(accessToken, repertoireId, 'e4 c5').expect(
            201,
        );

        await api()
            .delete(
                `/api/v1/me/repertoires/${repertoireId}/lines/${line.body.data.id}`,
            )
            .set('Authorization', `Bearer ${accessToken}`)
            .expect(204);
    });

    it('outro estudante não consegue apagar (404)', async () => {
        const ana = await registerAndLogin();
        const bia = await registerAndLogin();
        const repertoireId = await createRepertoire(ana.accessToken);
        const line = await addLine(
            ana.accessToken,
            repertoireId,
            'e4 c5',
        ).expect(201);

        await api()
            .delete(
                `/api/v1/me/repertoires/${repertoireId}/lines/${line.body.data.id}`,
            )
            .set('Authorization', `Bearer ${bia.accessToken}`)
            .expect(404);
    });
});
