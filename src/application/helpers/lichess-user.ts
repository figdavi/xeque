import {
    BusinessRuleError,
    ExternalServiceError,
} from '@domain/errors/app.error';
import { ILichessGateway } from '@domain/gateways/lichess.gateway';

// Usado no cadastro e na edição do estudante.
//
// Só recusa quando o Lichess CONFIRMA que o usuário não existe. Se o Lichess
// estiver fora do ar ou recusar a consulta (ex.: 429 por limite de IP, que
// acontece em servidores de nuvem como o Render), seguimos sem a checagem:
// o cadastro não pode depender de um serviço externo. No pior caso, um nome
// errado passa, e as estatísticas daquele estudante simplesmente ficam vazias.
export async function assertLichessUserExists(
    lichessGateway: ILichessGateway,
    username: string,
): Promise<void> {
    let user;
    try {
        user = await lichessGateway.getUser(username);
    } catch (error) {
        if (!(error instanceof ExternalServiceError)) throw error;
        console.warn(
            `[lichess] não foi possível verificar o usuário "${username}": ${error.message}`,
        );
        return;
    }

    if (!user) {
        throw new BusinessRuleError(
            `Usuário "${username}" não existe no Lichess.`,
        );
    }
}
