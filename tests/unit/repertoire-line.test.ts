import { beforeEach, describe, expect, it } from 'vitest';
import { AddRepertoireLineUseCase } from '@application/use-cases/add-repertoire-line';
import { Color } from '@domain/chess/line';
import { Opening } from '@domain/entities/opening';
import { Repertoire } from '@domain/entities/repertoire';
import {
    BusinessRuleError,
    ConflictError,
    NotFoundError,
    ValidationError,
} from '@domain/errors/app.error';
import { InMemoryOpeningRepository } from '@infrastructure/database/in-memory-opening.repository';
import { InMemoryRepertoireLineRepository } from '@infrastructure/database/in-memory-repertoire-line.repository';
import { InMemoryRepertoireRepository } from '@infrastructure/database/in-memory-repertoire.repository';

// A regra central do Xeque (o equivalente ao "limite de 6 Pokémons"):
// dentro de um repertório, cada posição em que é a vez do estudante só pode
// ter UMA resposta.

const STUDENT_ID = crypto.randomUUID();

let repertoires: InMemoryRepertoireRepository;
let lines: InMemoryRepertoireLineRepository;
let openings: InMemoryOpeningRepository;
let addLine: AddRepertoireLineUseCase;

beforeEach(() => {
    repertoires = new InMemoryRepertoireRepository();
    lines = new InMemoryRepertoireLineRepository();
    openings = new InMemoryOpeningRepository();
    addLine = new AddRepertoireLineUseCase(repertoires, lines, openings);

    openings.items.push(
        new Opening({
            eco: 'B20',
            name: 'Sicilian Defense',
            pgn: '1. e4 c5',
            uci: ['e2e4', 'c7c5'],
        }),
        new Opening({
            eco: 'B27',
            name: 'Sicilian Defense: Hyperaccelerated Dragon',
            pgn: '1. e4 c5 2. Nf3 g6',
            uci: ['e2e4', 'c7c5', 'g1f3', 'g7g6'],
        }),
    );
});

async function createRepertoire(color: Color, studentId = STUDENT_ID) {
    const repertoire = new Repertoire({ studentId, name: 'Principal', color });
    await repertoires.create(repertoire);
    return repertoire;
}

function add(repertoireId: string, moves: string[]) {
    return addLine.execute({ studentId: STUDENT_ID, repertoireId, moves });
}

describe('AddRepertoireLineUseCase', () => {
    it('salva a linha em SAN e UCI e liga à abertura mais específica', async () => {
        const repertoire = await createRepertoire('black');

        const { line, opening } = await add(repertoire.id, [
            'e4',
            'c5',
            'Nf3',
            'g6',
            'd4',
        ]);

        expect(line.moves).toEqual(['e4', 'c5', 'Nf3', 'g6', 'd4']);
        expect(line.uci).toEqual(['e2e4', 'c7c5', 'g1f3', 'g7g6', 'd2d4']);
        expect(opening?.eco).toBe('B27'); // e não B20, que é prefixo menor
        expect(line.openingId).toBe(opening?.id);
    });

    it('aceita lances do adversário ramificando a partir da mesma posição', async () => {
        const repertoire = await createRepertoire('black');
        await add(repertoire.id, ['e4', 'c5', 'Nf3', 'd6']);

        await expect(
            add(repertoire.id, ['e4', 'c5', 'c3', 'Nf6']),
        ).resolves.toBeDefined();
        expect(lines.items).toHaveLength(2);
    });

    it('recusa uma segunda resposta para a mesma posição (422)', async () => {
        const repertoire = await createRepertoire('black');
        await add(repertoire.id, ['e4', 'c5']);

        await expect(add(repertoire.id, ['e4', 'e5'])).rejects.toBeInstanceOf(
            BusinessRuleError,
        );
        expect(lines.items).toHaveLength(1);
    });

    it('detecta o conflito mesmo por transposição', async () => {
        const repertoire = await createRepertoire('white');
        // 1. Nf3 d5 2. d4 Nf6 e 1. d4 d5 2. Nf3 Nf6 chegam à mesma posição,
        // onde o repertório já responde 3. c4: 3. Bf4 seria uma segunda resposta
        await add(repertoire.id, ['Nf3', 'd5', 'd4', 'Nf6', 'c4']);

        await expect(
            add(repertoire.id, ['d4', 'd5', 'Nf3', 'Nf6', 'Bf4']),
        ).rejects.toBeInstanceOf(BusinessRuleError);
    });

    it('recusa linha repetida (409)', async () => {
        const repertoire = await createRepertoire('black');
        await add(repertoire.id, ['e4', 'c5']);

        await expect(add(repertoire.id, ['e4', 'c5'])).rejects.toBeInstanceOf(
            ConflictError,
        );
    });

    it('recusa lance ilegal (400)', async () => {
        const repertoire = await createRepertoire('black');

        await expect(add(repertoire.id, ['e4', 'e4'])).rejects.toThrow(
            ValidationError,
        );
        await expect(add(repertoire.id, ['e4', 'e4'])).rejects.toThrow(
            'Lance ilegal: e4 (lance 1 das pretas).',
        );
    });

    it('não deixa mexer no repertório de outro estudante (404)', async () => {
        const otherStudents = await createRepertoire(
            'black',
            crypto.randomUUID(),
        );

        await expect(
            add(otherStudents.id, ['e4', 'c5']),
        ).rejects.toBeInstanceOf(NotFoundError);
    });
});
