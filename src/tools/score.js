import { noteToFreq } from './sampler.js';
export function compileSongScore(song, pitchScale) {
    const visualSyllables = [];
    const events = [];
    let elapsedSec = 0;
    let lastVisualIdx = -1;
    song.sections.forEach((section, sectionIdx) => {
        const secPerBeat = 60 / section.bpm;
        section.notes.forEach((step) => {
            const durationSec = secPerBeat * step.duration;
            const baseFreq = noteToFreq(step.note);
            const scaledFreq = baseFreq !== null ? baseFreq * pitchScale : null;
            let eventVisualIdx = -1;
            if (step.note === null) {
                // Musical rest: pause highlight cleanly during silence
                eventVisualIdx = -1;
                // Preserve lineBreak if rest carries a phrase break
                if (step.lineBreak && visualSyllables.length > 0) {
                    visualSyllables[visualSyllables.length - 1].lineBreak = true;
                }
            }
            else if (step.syllable === '') {
                // Melisma: syllable continues across next musical note
                eventVisualIdx = lastVisualIdx;
                if (step.lineBreak && lastVisualIdx >= 0) {
                    visualSyllables[lastVisualIdx].lineBreak = true;
                }
            }
            else {
                const hasSpace = step.syllable.endsWith(' ');
                const cleanText = hasSpace ? step.syllable.trimEnd() : step.syllable;
                const newIdx = visualSyllables.length;
                visualSyllables.push({
                    id: newIdx,
                    text: cleanText,
                    sectionIdx,
                    hasSpace,
                    lineBreak: step.lineBreak,
                });
                lastVisualIdx = newIdx;
                eventVisualIdx = newIdx;
            }
            events.push({
                startSec: elapsedSec,
                durationSec,
                freq: scaledFreq,
                visualIdx: eventVisualIdx,
                sectionIdx,
            });
            elapsedSec += durationSec;
        });
    });
    return { visualSyllables, events, totalDurationSec: elapsedSec };
}
