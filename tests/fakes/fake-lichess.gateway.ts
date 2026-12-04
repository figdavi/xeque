import { Color } from '@domain/chess/line';
import {
    ILichessGateway,
    LichessUser,
    PlayerLineStats,
    PositionStats,
} from '@domain/gateways/lichess.gateway';

// Usuário que o fake trata como inexistente no Lichess
export const UNKNOWN_LICHESS_USER = 'usuario-inexistente';

// Substitui o Lichess nos testes: respostas fixas, sem rede
export class FakeLichessGateway implements ILichessGateway {
    async getPositionStats(_uci: string[]): Promise<PositionStats> {
        return {
            opening: null,
            games: { white: 10, draws: 5, black: 5, total: 20 },
            topMoves: [],
        };
    }

    async getUser(username: string): Promise<LichessUser | null> {
        if (username === UNKNOWN_LICHESS_USER) return null;
        return {
            username,
            ratings: { blitz: 1500, rapid: 1500, classical: null },
        };
    }

    async getPlayerStats(
        _username: string,
        _color: Color,
        _uci: string[],
    ): Promise<PlayerLineStats> {
        return { wins: 3, draws: 1, losses: 2, total: 6, partial: false };
    }
}
