import { vi } from 'vitest';

// Troca o gateway real do Lichess pelo fake: os testes não usam a rede.
// Importe este arquivo ANTES de qualquer import da aplicação.
vi.mock('@infrastructure/providers/lichess.gateway', async () => {
    const { FakeLichessGateway } =
        await import('../fakes/fake-lichess.gateway.js');
    return { LichessGateway: FakeLichessGateway };
});
