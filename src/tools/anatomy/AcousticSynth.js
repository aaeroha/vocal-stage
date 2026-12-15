import { computeDynamicFormants, mapVoiceTypeScale } from './constants.js';
function createGlottalWave(ctx) {
    const harmonics = 26;
    const real = new Float32Array(harmonics);
    const imag = new Float32Array(harmonics);
    for (let n = 1; n < harmonics; n++) {
        imag[n] = (1 / Math.pow(n, 1.18)) * (1 + 0.14 * Math.sin(n * 0.55));
    }
    return ctx.createPeriodicWave(real, imag);
}
function createNoiseBuffer(ctx) {
    const len = Math.floor(ctx.sampleRate * 2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
    }
    return buf;
}
/**
 * Web Audio Source-Filter Vocal Tract Synthesizer:
 * Glottal harmonic source + aspiration noise routed through cascaded F1/F2/F3 resonators.
 */
export class AcousticSynth {
    ctx = null;
    glottalOsc = null;
    sourceGain = null;
    noiseSrc = null;
    noiseFilter = null;
    noiseGain = null;
    f1Filter = null;
    f2Filter = null;
    f3Filter = null;
    nasalGain = null;
    masterGain = null;
    running = false;
    sequenceTimer = null;
    ensureGraph() {
        if (typeof window === 'undefined')
            return null;
        if (!this.ctx) {
            const Ctx = window.AudioContext ||
                window.webkitAudioContext;
            if (!Ctx)
                return null;
            this.ctx = new Ctx();
        }
        if (this.ctx.state === 'suspended') {
            void this.ctx.resume();
        }
        if (!this.masterGain) {
            const ctx = this.ctx;
            const master = ctx.createGain();
            master.gain.value = 0;
            master.connect(ctx.destination);
            this.masterGain = master;
            const f1 = ctx.createBiquadFilter();
            f1.type = 'bandpass';
            f1.Q.value = 7.2;
            const f2 = ctx.createBiquadFilter();
            f2.type = 'bandpass';
            f2.Q.value = 9.0;
            const f3 = ctx.createBiquadFilter();
            f3.type = 'bandpass';
            f3.Q.value = 10.5;
            const nasalF = ctx.createBiquadFilter();
            nasalF.type = 'lowpass';
            nasalF.frequency.value = 340;
            const nasalG = ctx.createGain();
            nasalG.gain.value = 0;
            // Parallel formant bank yields crisp clear vowels without filter cascade attenuation
            const oralMix = ctx.createGain();
            oralMix.gain.value = 0.85;
            f1.connect(oralMix);
            f2.connect(oralMix);
            f3.connect(oralMix);
            oralMix.connect(master);
            nasalF.connect(nasalG);
            nasalG.connect(master);
            this.f1Filter = f1;
            this.f2Filter = f2;
            this.f3Filter = f3;
            this.nasalGain = nasalG;
            // Glottal harmonic oscillator
            const osc = ctx.createOscillator();
            osc.setPeriodicWave(createGlottalWave(ctx));
            const srcG = ctx.createGain();
            srcG.gain.value = 0.72;
            osc.connect(srcG);
            srcG.connect(f1);
            srcG.connect(f2);
            srcG.connect(f3);
            srcG.connect(nasalF);
            osc.start();
            // Aspiration & frication noise source
            const noise = ctx.createBufferSource();
            noise.buffer = createNoiseBuffer(ctx);
            noise.loop = true;
            const nFilt = ctx.createBiquadFilter();
            nFilt.type = 'bandpass';
            nFilt.frequency.value = 1800;
            nFilt.Q.value = 1.4;
            const nGain = ctx.createGain();
            nGain.gain.value = 0.04;
            noise.connect(nFilt);
            nFilt.connect(nGain);
            nGain.connect(f1);
            nGain.connect(f2);
            nGain.connect(f3);
            nGain.connect(master);
            noise.start();
            this.glottalOsc = osc;
            this.sourceGain = srcG;
            this.noiseSrc = noise;
            this.noiseFilter = nFilt;
            this.noiseGain = nGain;
        }
        return this.ctx;
    }
    startContinuous(state) {
        const ctx = this.ensureGraph();
        if (!ctx || !this.masterGain)
            return;
        this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
        this.running = true;
        this.updateContinuous(state);
    }
    updateContinuous(state) {
        if (!this.running || !this.ctx || !this.masterGain || !this.glottalOsc)
            return;
        if (this.ctx.state === 'suspended') {
            void this.ctx.resume();
        }
        const t = this.ctx.currentTime;
        const scale = mapVoiceTypeScale(state.voiceType);
        const dyn = computeDynamicFormants(state);
        this.glottalOsc.frequency.setTargetAtTime(state.pitchHz, t, 0.035);
        this.f1Filter?.frequency.setTargetAtTime(Math.min(1800, dyn.f1), t, 0.04);
        this.f2Filter?.frequency.setTargetAtTime(Math.min(3400, dyn.f2), t, 0.04);
        // Steady clean timbre modulation across stroboRate (zero volume pulsation on default playback)
        const stroboTimbreScale = state.stroboRate === 'slow' ? 0.9 : state.stroboRate === 'fast' ? 1.0 : 1.12;
        const stroboFocusQ = state.stroboRate === 'slow' ? 8.2 : state.stroboRate === 'fast' ? 10.5 : 13.0;
        const stroboGainMul = state.stroboRate === 'slow' ? 0.92 : state.stroboRate === 'fast' ? 1.0 : 1.12;
        this.f3Filter?.frequency.setTargetAtTime(Math.min(4400, dyn.f3 * stroboTimbreScale), t, 0.04);
        this.f3Filter?.Q.setTargetAtTime(stroboFocusQ, t, 0.04);
        // Glottis closed or open: silence periodic voice; vibrating: audible tone
        const isBreathing = state.glottis === 'open';
        const isSilentGlottis = state.glottis !== 'vibrating' || isBreathing;
        const pressureDrive = 0.65 + (state.subglotticPressure / 24) * 0.55;
        const closureBoost = 0.45 + (state.foldClosure / 100) * 0.55;
        const targetVoice = isSilentGlottis ? 0.0 : state.volume * 0.24 * pressureDrive * closureBoost * stroboGainMul;
        const breathAmp = isBreathing
            ? state.volume * (0.04 + state.breathiness * 0.1)
            : state.glottis === 'closed'
                ? 0
                : state.volume * (state.breathiness * 0.16 + (state.stroboRate === 'slow' ? 0.014 : 0));
        this.sourceGain?.gain.setTargetAtTime(isSilentGlottis ? 0 : 0.78 * stroboGainMul, t, 0.03);
        this.noiseFilter?.frequency.setTargetAtTime(1600 * scale, t, 0.04);
        this.noiseGain?.gain.setTargetAtTime(breathAmp, t, 0.03);
        this.nasalGain?.gain.setTargetAtTime(state.velumLowered * state.volume * 0.18, t, 0.04);
        this.masterGain.gain.setTargetAtTime(Math.max(targetVoice, breathAmp * 0.9), t, 0.04);
    }
    stopContinuous() {
        this.running = false;
        if (this.ctx && this.masterGain) {
            this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
            this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
        }
    }
    /** Immediately silences audio and suspends Web Audio context (e.g. phone screen lock or scroll-away). */
    suspendForBackground() {
        this.stopSpeechSequence();
        this.running = false;
        if (this.ctx && this.masterGain) {
            const t = this.ctx.currentTime;
            this.masterGain.gain.cancelScheduledValues(t);
            this.masterGain.gain.setValueAtTime(0, t);
            if (this.ctx.state === 'running') {
                void this.ctx.suspend().catch(() => { });
            }
        }
    }
    /**
     * One-shot CV syllable synthesis ([п/б/м/т/д/н/к/г/х] + active vowel)
     * with authentic closure dip, burst transient / nasal murmur, and formant glide.
     */
    playConsonantSyllable(consonant, vowel, pitchHz, voiceType, volume) {
        const ctx = this.ensureGraph();
        if (!ctx || !this.masterGain || !this.glottalOsc)
            return;
        const scale = mapVoiceTypeScale(voiceType);
        const now = ctx.currentTime;
        this.glottalOsc.frequency.setValueAtTime(pitchHz, now);
        const f1T = vowel.f1 * scale;
        const f2T = vowel.f2 * scale;
        const f3T = vowel.f3 * scale;
        const closureF2 = consonant.closureTarget === 'lips'
            ? 780 * scale
            : consonant.closureTarget === 'alveolar'
                ? 1820 * scale
                : 1320 * scale;
        const burstFreq = consonant.closureTarget === 'lips'
            ? 850
            : consonant.closureTarget === 'alveolar'
                ? 3200
                : 1650;
        // 0..140ms: consonant closure / murmur / fricative; 140..580ms: vowel steady state
        const holdDur = 0.14;
        const totalDur = 0.62;
        this.f1Filter?.frequency.cancelScheduledValues(now);
        this.f2Filter?.frequency.cancelScheduledValues(now);
        this.f3Filter?.frequency.cancelScheduledValues(now);
        this.sourceGain?.gain.cancelScheduledValues(now);
        this.noiseGain?.gain.cancelScheduledValues(now);
        this.nasalGain?.gain.cancelScheduledValues(now);
        this.masterGain.gain.cancelScheduledValues(now);
        this.f1Filter?.frequency.setValueAtTime(280 * scale, now);
        this.f1Filter?.frequency.exponentialRampToValueAtTime(Math.max(180, f1T), now + holdDur + 0.09);
        this.f2Filter?.frequency.setValueAtTime(closureF2, now);
        this.f2Filter?.frequency.exponentialRampToValueAtTime(Math.max(300, f2T), now + holdDur + 0.09);
        this.f3Filter?.frequency.setTargetAtTime(f3T, now + holdDur, 0.05);
        const v = Math.max(0, Math.min(1, volume)) * 0.28;
        if (consonant.nasal) {
            // [m, n]: nasal murmur throughout closure
            this.sourceGain?.gain.setValueAtTime(0.55, now);
            this.nasalGain?.gain.setValueAtTime(v * 0.9, now);
            this.nasalGain?.gain.linearRampToValueAtTime(0, now + holdDur + 0.08);
            this.noiseGain?.gain.setValueAtTime(0.01, now);
            this.masterGain.gain.setValueAtTime(v, now);
        }
        else if (consonant.fricative) {
            // [x]: turbulent velar noise before vowel
            this.noiseFilter?.frequency.setValueAtTime(burstFreq, now);
            this.sourceGain?.gain.setValueAtTime(0.0, now);
            this.sourceGain?.gain.setValueAtTime(0.8, now + holdDur);
            this.noiseGain?.gain.setValueAtTime(0.32, now);
            this.noiseGain?.gain.linearRampToValueAtTime(0.02, now + holdDur + 0.05);
            this.masterGain.gain.setValueAtTime(v, now);
        }
        else {
            // Plosives [p/b/t/d/k/g]
            this.noiseFilter?.frequency.setValueAtTime(burstFreq, now);
            if (consonant.voiced) {
                this.sourceGain?.gain.setValueAtTime(0.32, now);
                this.sourceGain?.gain.linearRampToValueAtTime(0.85, now + holdDur + 0.02);
                this.noiseGain?.gain.setValueAtTime(0.01, now);
                this.noiseGain?.gain.setValueAtTime(0.24, now + holdDur);
                this.noiseGain?.gain.exponentialRampToValueAtTime(0.02, now + holdDur + 0.04);
            }
            else {
                this.sourceGain?.gain.setValueAtTime(0.0, now);
                this.sourceGain?.gain.setValueAtTime(0.82, now + holdDur + 0.035);
                this.noiseGain?.gain.setValueAtTime(0.0, now);
                this.noiseGain?.gain.setValueAtTime(0.38, now + holdDur);
                this.noiseGain?.gain.exponentialRampToValueAtTime(0.02, now + holdDur + 0.055);
            }
            this.masterGain.gain.setValueAtTime(v, now);
        }
        if (!this.running) {
            this.masterGain.gain.setValueAtTime(v, now + totalDur - 0.12);
            this.masterGain.gain.linearRampToValueAtTime(0, now + totalDur);
        }
    }
    stopSpeechSequence() {
        if (this.sequenceTimer !== null) {
            window.clearTimeout(this.sequenceTimer);
            this.sequenceTimer = null;
        }
        if (!this.running && this.ctx && this.masterGain) {
            this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
        }
    }
    speakSequence(frames, pitchHz, voiceType, volume, _tempo, onStep) {
        this.stopSpeechSequence();
        if (!frames.length) {
            onStep(-1, null);
            return;
        }
        const ctx = this.ensureGraph();
        if (!ctx || !this.masterGain || !this.glottalOsc)
            return;
        const scale = mapVoiceTypeScale(voiceType);
        const vol = Math.max(0, Math.min(1, volume)) * 0.28;
        let idx = 0;
        const runNext = () => {
            if (idx >= frames.length) {
                if (!this.running && this.masterGain && this.ctx) {
                    this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
                }
                onStep(-1, null);
                return;
            }
            const f = frames[idx];
            onStep(idx, f);
            const t = ctx.currentTime;
            if (f.ipa === '·') {
                this.masterGain.gain.setTargetAtTime(0, t, 0.02);
            }
            else {
                this.glottalOsc.frequency.setTargetAtTime(pitchHz * (f.isVowel ? 1 : 0.96), t, 0.025);
                this.f1Filter?.frequency.setTargetAtTime(f.f1 * scale, t, 0.025);
                this.f2Filter?.frequency.setTargetAtTime(f.f2 * scale, t, 0.025);
                this.f3Filter?.frequency.setTargetAtTime(f.f3 * scale, t, 0.025);
                this.sourceGain?.gain.setTargetAtTime(f.voiced ? 0.8 : 0.02, t, 0.015);
                this.noiseGain?.gain.setTargetAtTime(f.fricative ? 0.26 : f.voiced ? 0.03 : 0.22, t, 0.015);
                this.nasalGain?.gain.setTargetAtTime(f.nasal ? vol * 0.9 : 0, t, 0.02);
                this.masterGain.gain.setTargetAtTime(vol, t, 0.02);
            }
            idx++;
            this.sequenceTimer = window.setTimeout(runNext, f.durationMs);
        };
        runNext();
    }
    dispose() {
        this.stopSpeechSequence();
        this.stopContinuous();
        try {
            this.glottalOsc?.stop();
            this.noiseSrc?.stop();
        }
        catch {
            // ignore if already stopped
        }
        if (this.ctx) {
            void this.ctx.close();
            this.ctx = null;
        }
    }
}
