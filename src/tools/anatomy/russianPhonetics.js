import { CONSONANT_TARGETS, VOWEL_TARGETS } from './constants.js';
const VOWEL_BY_ID = new Map(VOWEL_TARGETS.map((v) => [v.id, v]));
const CONS_BY_ID = new Map(CONSONANT_TARGETS.map((c) => [c.id, c]));
function makeVowelFrame(char, ipa, vowelId, ms) {
    const v = VOWEL_BY_ID.get(vowelId) ?? VOWEL_TARGETS[3];
    return {
        char,
        ipa,
        isVowel: true,
        f1: v.f1,
        f2: v.f2,
        f3: v.f3,
        tongueX: v.tongueX,
        tongueY: v.tongueY,
        jawOpen: v.jawOpen,
        lipRound: v.lipRound,
        velumLowered: 0.04,
        voiced: true,
        nasal: false,
        fricative: false,
        closure: 'none',
        durationMs: ms,
    };
}
function makeConsFrame(char, ipa, consId, ms, overrides = {}) {
    const c = CONS_BY_ID.get(consId);
    return {
        char,
        ipa,
        isVowel: false,
        f1: 320,
        f2: c?.closureTarget === 'lips' ? 850 : c?.closureTarget === 'alveolar' ? 1750 : 1200,
        f3: 2450,
        tongueX: c?.tongueX ?? 0.5,
        tongueY: c?.tongueY ?? 0.5,
        jawOpen: 0.16,
        lipRound: 0,
        velumLowered: c?.nasal ? 0.92 : 0.04,
        voiced: c?.voiced ?? true,
        nasal: c?.nasal ?? false,
        fricative: Boolean(c?.fricative),
        closure: c?.closureTarget ?? 'alveolar',
        durationMs: ms,
        ...overrides,
    };
}
/**
 * Lightweight deterministic Russian grapheme-to-phoneme frame generator
 * driving the 3D articulatory tract & formant synthesizer word-by-word.
 */
export function textToRussianPhonemeFrames(input, tempo) {
    const clean = input.trim().toLowerCase();
    const rate = tempo === 'slow' ? 1.55 : tempo === 'fast' ? 0.68 : 1.0;
    const vMs = Math.round(215 * rate);
    const cMs = Math.round(115 * rate);
    const pauseMs = Math.round(160 * rate);
    const frames = [];
    for (let i = 0; i < clean.length; i++) {
        const ch = clean[i];
        if (ch === ' ' || ch === ',' || ch === '.' || ch === '!' || ch === '?' || ch === '—' || ch === '-') {
            if (frames.length > 0 && frames[frames.length - 1].ipa !== '·') {
                frames.push({
                    char: ' ',
                    ipa: '·',
                    isVowel: false,
                    f1: 500,
                    f2: 1400,
                    f3: 2500,
                    tongueX: 0.45,
                    tongueY: 0.3,
                    jawOpen: 0.12,
                    lipRound: 0,
                    velumLowered: 0.15,
                    voiced: false,
                    nasal: false,
                    fricative: false,
                    closure: 'none',
                    durationMs: pauseMs,
                });
            }
            continue;
        }
        switch (ch) {
            case 'а':
                frames.push(makeVowelFrame(ch, 'a', 'a', vMs));
                break;
            case 'я':
                frames.push(makeConsFrame(ch, 'j', 'kh', Math.round(cMs * 0.6), { voiced: true, fricative: true, closure: 'alveolar', tongueX: 0.9, tongueY: 0.92, f1: 280, f2: 2220 }));
                frames.push(makeVowelFrame(ch, 'a', 'a', vMs));
                break;
            case 'о':
                frames.push(makeVowelFrame(ch, 'o', 'o', vMs));
                break;
            case 'ё':
                frames.push(makeConsFrame(ch, 'j', 'kh', Math.round(cMs * 0.6), { voiced: true, fricative: true, closure: 'alveolar', tongueX: 0.9, tongueY: 0.92, f1: 280, f2: 2220 }));
                frames.push(makeVowelFrame(ch, 'o', 'oe', vMs));
                break;
            case 'у':
                frames.push(makeVowelFrame(ch, 'u', 'u', vMs));
                break;
            case 'ю':
                frames.push(makeConsFrame(ch, 'j', 'kh', Math.round(cMs * 0.6), { voiced: true, fricative: true, closure: 'alveolar', tongueX: 0.9, tongueY: 0.92, f1: 280, f2: 2220 }));
                frames.push(makeVowelFrame(ch, 'u', 'u', vMs));
                break;
            case 'э':
                frames.push(makeVowelFrame(ch, 'ɛ', 'eh', vMs));
                break;
            case 'е':
                frames.push(makeVowelFrame(ch, 'e', 'e', vMs));
                break;
            case 'и':
                frames.push(makeVowelFrame(ch, 'i', 'i', vMs));
                break;
            case 'й':
                frames.push(makeConsFrame(ch, 'j', 'kh', Math.round(cMs * 0.85), { voiced: true, fricative: true, closure: 'alveolar', tongueX: 0.9, tongueY: 0.94, f1: 270, f2: 2280 }));
                break;
            case 'ы':
                frames.push(makeVowelFrame(ch, 'ɨ', 'y', vMs));
                break;
            case 'п':
                frames.push(makeConsFrame(ch, 'p', 'p', cMs));
                break;
            case 'б':
                frames.push(makeConsFrame(ch, 'b', 'b', cMs));
                break;
            case 'м':
                frames.push(makeConsFrame(ch, 'm', 'm', Math.round(cMs * 1.15)));
                break;
            case 'ф':
                frames.push(makeConsFrame(ch, 'f', 'p', cMs, { fricative: true, jawOpen: 0.14 }));
                break;
            case 'в':
                frames.push(makeConsFrame(ch, 'v', 'b', cMs, { fricative: true, jawOpen: 0.16 }));
                break;
            case 'т':
                frames.push(makeConsFrame(ch, 't', 't', cMs));
                break;
            case 'д':
                frames.push(makeConsFrame(ch, 'd', 'd', cMs));
                break;
            case 'н':
                frames.push(makeConsFrame(ch, 'n', 'n', Math.round(cMs * 1.15)));
                break;
            case 'с':
                frames.push(makeConsFrame(ch, 's', 't', cMs, { fricative: true, tongueX: 0.92, tongueY: 0.86 }));
                break;
            case 'з':
                frames.push(makeConsFrame(ch, 'z', 'd', cMs, { fricative: true, tongueX: 0.92, tongueY: 0.86 }));
                break;
            case 'ц':
                frames.push(makeConsFrame(ch, 'ts', 't', Math.round(cMs * 1.1), { fricative: true }));
                break;
            case 'ш':
            case 'щ':
                frames.push(makeConsFrame(ch, ch === 'щ' ? 'ɕ' : 'ʂ', 't', Math.round(cMs * 1.15), { fricative: true, tongueX: 0.72, tongueY: 0.84, lipRound: 0.45 }));
                break;
            case 'ж':
                frames.push(makeConsFrame(ch, 'ʐ', 'd', cMs, { fricative: true, tongueX: 0.7, tongueY: 0.82, lipRound: 0.45 }));
                break;
            case 'ч':
                frames.push(makeConsFrame(ch, 'tɕ', 't', cMs, { fricative: true, tongueX: 0.82, tongueY: 0.88 }));
                break;
            case 'л':
                frames.push(makeConsFrame(ch, 'l', 'd', Math.round(cMs * 1.05), { nasal: false, fricative: false, tongueX: 0.88, tongueY: 0.88, f1: 360, f2: 1120 }));
                break;
            case 'р':
                frames.push(makeConsFrame(ch, 'r', 'd', Math.round(cMs * 1.1), { fricative: false, tongueX: 0.85, tongueY: 0.84, f1: 420, f2: 1380 }));
                break;
            case 'к':
                frames.push(makeConsFrame(ch, 'k', 'k', cMs));
                break;
            case 'г':
                frames.push(makeConsFrame(ch, 'ɡ', 'g', cMs));
                break;
            case 'х':
                frames.push(makeConsFrame(ch, 'x', 'kh', Math.round(cMs * 1.15)));
                break;
            default:
                break;
        }
    }
    return frames;
}
