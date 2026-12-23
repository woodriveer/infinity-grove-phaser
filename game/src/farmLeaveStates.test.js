import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

//  Voltar à campanha answers the pointer like the other buttons of the Mapa; the states live in the stylesheet (spec late-game-rebalance T8a)
describe('Voltar à campanha in the stylesheet', () => {
    const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'style.css'), 'utf8');
    const rule = (selector) => css.split('}').find((block) => block.includes(selector))?.split('{')[1]?.trim();

    it('brightens while hovered', () => {
        expect(rule('.farm-leave:hover:not(:disabled)')).toBe('filter: brightness(1.15);');
    });

    it('darkens while pressed', () => {
        expect(rule('.farm-leave:active:not(:disabled)')).toBe('filter: brightness(0.9);');
    });
});
