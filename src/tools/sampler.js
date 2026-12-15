import { asset } from '../assets.js';
const ANCHOR_NOTES = [
    { name: 'F2', midi: 41 },
    { name: 'A2', midi: 45 },
    { name: 'Db3', midi: 49 },
    { name: 'F3', midi: 53 },
    { name: 'A3', midi: 57 },
    { name: 'Db4', midi: 61 },
    { name: 'F4', midi: 65 },
    { name: 'A4', midi: 69 },
    { name: 'C5', midi: 72 },
];
// Fundamental offset (cents) of each recorded piano sample vs A4 = 440 Hz.
// Measured on the sustained part of the local MP3s (30–900 ms).
const pianoTuning = { F2:2.5, A2:1, Db3:6.75, F3:8.25, A3:3, Db4:7.25, F4:5.75, A4:4.75, C5:9.75 }
function sampleRateRatio(instrument, anchor, midi) {
    const cents = instrument === 'piano' ? pianoTuning[anchor.name] : 0;
    return 2 ** ((midi - anchor.midi - cents / 100) / 12);
}
const SEMITONE_OFFSETS = {
    C: -9,
    'C#': -8,
    Db: -8,
    D: -7,
    'D#': -6,
    Eb: -6,
    E: -5,
    F: -4,
    'F#': -3,
    Gb: -3,
    G: -2,
    'G#': -1,
    Ab: -1,
    A: 0,
    'A#': 1,
    Bb: 1,
    B: 2,
};
const bufferCache = new Map();
const pendingFetches = new Map();
let sharedAudioCtx = null;
let sharedAnalyser = null;
let sharedOutGain = null;
let backgroundHooksAttached = false;
export function getSharedAudioContext() {
    if (!backgroundHooksAttached && typeof document !== 'undefined') {
        backgroundHooksAttached = true;
        const suspendSharedCtx = () => {
            if (sharedAudioCtx && sharedAudioCtx.state === 'running') {
                void sharedAudioCtx.suspend().catch(() => { });
            }
        };
        document.addEventListener('visibilitychange', () => {
            if (document.hidden)
                suspendSharedCtx();
        });
        window.addEventListener('pagehide', suspendSharedCtx);
    }
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
        const AudioCtx = window.AudioContext ||
            window.webkitAudioContext;
        sharedAudioCtx = new AudioCtx();
        sharedAnalyser = null;
        sharedOutGain = null;
    }
    if (sharedAudioCtx.state === 'suspended') {
        sharedAudioCtx.resume().catch(() => { });
    }
    return sharedAudioCtx;
}
function getAudioOutputNode(ctx) {
    if (!sharedAnalyser || !sharedOutGain || sharedAnalyser.context !== ctx) {
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.62;
        analyser.minDecibels = -86;
        analyser.maxDecibels = -18;
        const outGain = ctx.createGain();
        outGain.gain.value = 1;
        outGain.connect(analyser);
        analyser.connect(ctx.destination);
        sharedAnalyser = analyser;
        sharedOutGain = outGain;
    }
    return sharedOutGain;
}
/**
 * Returns the active Web Audio AnalyserNode when sound has been initialized
 * so UI visualizers (e.g. VocalPiano LCD) react in real time to played notes.
 */
export function getAudioAnalyser() {
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed')
        return null;
    return sharedAnalyser;
}
/**
 * Standard equal-temperament note-to-frequency conversion (A4 = 440 Hz).
 */
export function noteToFreq(note) {
    if (!note)
        return null;
    const match = note.match(/^([A-G][#b]?)(-?\d)$/);
    if (!match)
        return null;
    const baseOffset = SEMITONE_OFFSETS[match[1]];
    if (baseOffset === undefined)
        return null;
    const semitonesFromA4 = baseOffset + (Number(match[2]) - 4) * 12;
    return 440 * Math.pow(2, semitonesFromA4 / 12);
}
function freqToMidi(freq) {
    return 69 + 12 * Math.log2(freq / 440);
}
function findClosestAnchor(targetMidi) {
    let closest = ANCHOR_NOTES[0];
    let minDiff = Math.abs(targetMidi - closest.midi);
    for (let i = 1; i < ANCHOR_NOTES.length; i++) {
        const diff = Math.abs(targetMidi - ANCHOR_NOTES[i].midi);
        if (diff < minDiff) {
            minDiff = diff;
            closest = ANCHOR_NOTES[i];
        }
    }
    return closest;
}
async function loadAnchorBuffer(ctx, instrument, anchorName) {
    const cacheKey = `${instrument}:${anchorName}`;
    const cached = bufferCache.get(cacheKey);
    if (cached)
        return cached;
    const existingPromise = pendingFetches.get(cacheKey);
    if (existingPromise)
        return existingPromise;
    const promise = (async () => {
        try {
            const res = await fetch(asset('media/instruments/' + instrument + '/' + anchorName + '.mp3'));
            if (!res.ok)
                return null;
            const arr = await res.arrayBuffer();
            const decoded = await ctx.decodeAudioData(arr);
            bufferCache.set(cacheKey, decoded);
            return decoded;
        }
        catch {
            return null;
        }
        finally {
            pendingFetches.delete(cacheKey);
        }
    })();
    pendingFetches.set(cacheKey, promise);
    return promise;
}
/**
 * Quietly preload the 9 compact MP3 anchor buffers for the chosen instrument
 * so subsequent key presses and karaoke notes play with zero delay.
 */
export async function preloadInstrument(instrument) {
    const ctx = getSharedAudioContext();
    await Promise.all(ANCHOR_NOTES.map((a) => loadAnchorBuffer(ctx, instrument, a.name)));
}
/**
 * Play a real sampled acoustic instrument note immediately.
 */
export async function playInstrumentSample(freq, instrument = 'piano', durationSec = 1.4, volume = 0.72, signal) {
    const ctx = getSharedAudioContext();
    const targetMidi = freqToMidi(freq);
    const anchor = findClosestAnchor(targetMidi);
    const buffer = await loadAnchorBuffer(ctx, instrument, anchor.name);
    if (signal?.aborted) return;
    if (!buffer) throw Error('Sample unavailable');
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = sampleRateRatio(instrument, anchor, targetMidi);
    const gain = ctx.createGain();
    const now = ctx.currentTime;
    const playDur = Math.min(durationSec, Math.max(0.25, buffer.duration));
    gain.gain.setValueAtTime(volume, now);
    gain.gain.setValueAtTime(volume, now + Math.max(0.05, playDur - 0.18));
    gain.gain.exponentialRampToValueAtTime(0.001, now + playDur);
    source.connect(gain).connect(getAudioOutputNode(ctx));
    const stop = () => source.stop();
    signal?.addEventListener("abort", stop, { once: true });
    source.onended = () => signal?.removeEventListener("abort", stop);
    source.start(now);
    source.stop(now + playDur + 0.02);
}
/**
 * Schedule an entire song onto the hardware Web Audio clock (`ctx.currentTime`)
 * for sample-accurate BPM rhythm without setTimeout audio jitter.
 * Returns a cleanup function that stops all scheduled notes immediately.
 */
export async function scheduleSongPlayback(events, instrument = 'piano', leadInSec = 0.35, volume = 0.4, signal) {
    await preloadInstrument(instrument);
    const ctx = getSharedAudioContext();
    const audioStartTime = ctx.currentTime + leadInSec;
    if (signal?.aborted)
        return { audioStartTime, stop: () => { } };
    // Validate before scheduling, so a failed sample cannot leave a partial melody playing.
    for (const {freq} of events) {
        if (freq && !bufferCache.has(instrument + ':' + findClosestAnchor(freqToMidi(freq)).name))
            throw Error('Sample unavailable');
    }
    const activeNodes = [];
    for (const ev of events) {
        if (!ev.freq)
            continue;
        const targetMidi = freqToMidi(ev.freq);
        const anchor = findClosestAnchor(targetMidi);
        const buffer = bufferCache.get(`${instrument}:${anchor.name}`);
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = sampleRateRatio(instrument, anchor, targetMidi);
        const gain = ctx.createGain();
        const noteStart = audioStartTime + ev.startSec;
        const playDur = Math.min(Math.max(0.2, ev.durationSec + 0.08), buffer.duration / source.playbackRate.value);
        gain.gain.setValueAtTime(0.0001, noteStart);
        gain.gain.linearRampToValueAtTime(volume, noteStart + 0.015);
        gain.gain.setValueAtTime(volume, noteStart + Math.max(0.04, playDur - 0.12));
        gain.gain.exponentialRampToValueAtTime(0.0001, noteStart + playDur);
        source.connect(gain).connect(getAudioOutputNode(ctx));
        source.start(noteStart);
        source.stop(noteStart + playDur + 0.02);
        activeNodes.push({ source, gain });
    }
    const stop = () => {
        signal?.removeEventListener("abort", stop);
        activeNodes.forEach(({ source, gain }) => {
            try {
                gain.gain.cancelScheduledValues(ctx.currentTime);
                gain.gain.setValueAtTime(0.0001, ctx.currentTime);
                source.stop();
            }
            catch {
                // already stopped
            }
        });
    };
    signal?.addEventListener("abort", stop, { once: true });
    return { audioStartTime, stop };
}
