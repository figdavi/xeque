import './mock-lichess';
import { afterAll, describe, expect, it } from 'vitest';
import { api, prisma } from './helpers';

afterAll(() => prisma.$disconnect());

describe('infraestrutura', () => {
    it('GET /health responde ok quando o banco está de pé', async () => {
        const res = await api().get('/health').expect(200);
        expect(res.body).toEqual({ status: 'ok', database: 'ok' });
    });

    it('o Swagger está no ar', async () => {
        await api().get('/api/docs/').expect(200);
    });

    it('os headers do Helmet estão presentes', async () => {
        const res = await api().get('/health');
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['x-powered-by']).toBeUndefined();
    });
});
