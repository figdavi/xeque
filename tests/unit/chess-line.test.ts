import { describe, expect, it } from 'vitest';
import { formatLine, parseLine, tokenizeMoves } from '@domain/chess/line';

describe('linha de xadrez (domínio)', () => {
    it('aceita a notação com números de lance', () => {
        expect(tokenizeMoves('1. e4 c5 2.Nf3  d6')).toEqual([
            'e4',
            'c5',
            'Nf3',
            'd6',
        ]);
    });

    it('converte SAN para UCI', () => {
        expect(parseLine(['e4', 'c5', 'Nf3']).uci).toEqual([
            'e2e4',
            'c7c5',
            'g1f3',
        ]);
    });

    it('formata a linha com os números de lance', () => {
        expect(formatLine(['e4', 'c5', 'Nf3'])).toBe('1. e4 c5 2. Nf3');
    });
});
