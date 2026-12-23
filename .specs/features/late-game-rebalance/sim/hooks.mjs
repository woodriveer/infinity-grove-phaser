// Loads the real game domain (game/src/domain) in plain Node: the modules import each other without `.js`. The multiplier of a
// disadvantaged triad hit is read from globalThis.SIM_WEAK, so one run compares the element table of today (0.5) with this spec's (0.3).
import { registerHooks } from 'node:module';

registerHooks({
    resolve: (specifier, context, next) => next(/^\.{1,2}\//.test(specifier) && !/\.\w+$/.test(specifier) ? `${specifier}.js` : specifier, context),
    load: (url, context, next) =>
    {
        const loaded = next(url, context);

        if (!url.endsWith('/domain/combat/elements.js')) return loaded;

        const source = String(loaded.source);
        if (!source.includes('? STRONG : WEAK;')) throw new Error('elements.js: the line that picks STRONG or WEAK was not found');

        return { ...loaded, source: source.replace('? STRONG : WEAK;', '? STRONG : (globalThis.SIM_WEAK ?? WEAK);') };
    }
});
