import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronUp,
  HelpCircle,
  Maximize2,
  Play,
  RotateCcw,
  RotateCw,
  X,
} from 'lucide-react';
import { AnimPianoKeysIcon } from './AnimatedIcons';
import { VOICE_TYPES } from '../data/content';
import { useReveal } from '../hooks/useReveal';
import { useScrollLock } from '../hooks/useScrollLock';
import {
  getAudioAnalyser,
  playInstrumentSample,
  preloadInstrument,
  type InstrumentType,
} from '../utils/instrumentSampler';
import { HardwareKnob, HardwareLedSwitch } from './PianoHardwareControls';

interface PianoEqualizerProps {
  isActive: boolean;
  freqHz: number;
  instrument: InstrumentType;
  className?: string;
}

const EQ_BANDS = 20;
const EQ_SEGMENTS = 7;

/**
 * High-contrast 20-band logarithmic LED studio equalizer with peak-hold indicators,
 * reading live FFT spectrum (80 Hz – 4.8 kHz) from Web Audio AnalyserNode
 * with harmonic attack assist when a key is struck.
 */
function PianoEqualizer({ isActive, freqHz, instrument, className = '' }: PianoEqualizerProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeRef = useRef(isActive);
  activeRef.current = isActive;
  const freqRef = useRef(freqHz);
  freqRef.current = freqHz;
  const instRef = useRef(instrument);
  instRef.current = instrument;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 168;
    let H = 44;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      W = Math.max(110, Math.round(rect.width || 168));
      H = Math.max(36, Math.round(rect.height || 44));
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(canvas);

    let freqData = new Uint8Array(1024);
    const levels = new Float32Array(EQ_BANDS);
    const peaks = new Float32Array(EQ_BANDS);
    const peakHoldTimers = new Float32Array(EQ_BANDS);

    const minF = 75;
    const maxF = 4800;
    let rafId = 0;
    let lastTime = performance.now();

    const draw = (now: number) => {
      rafId = requestAnimationFrame(draw);
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, W, H);

      const analyser = getAudioAnalyser();
      let sampleRate = 48000;
      let fftSize = 2048;
      let hasAudio = false;

      if (analyser) {
        sampleRate = analyser.context.sampleRate || 48000;
        fftSize = analyser.fftSize || 2048;
        if (freqData.length !== analyser.frequencyBinCount) {
          freqData = new Uint8Array(analyser.frequencyBinCount);
        }
        analyser.getByteFrequencyData(freqData);
        for (let i = 1; i < Math.min(freqData.length, 280); i++) {
          if (freqData[i] > 6) {
            hasAudio = true;
            break;
          }
        }
      }

      const f0 = Math.max(70, Math.min(800, freqRef.current || 220));
      const padX = 4;
      const padY = 4;
      const usableW = W - padX * 2;
      const usableH = H - padY * 2;
      const bandW = usableW / EQ_BANDS;
      const barW = Math.max(3, Math.floor(bandW - 2));
      const segGap = 1.5;
      const segH = Math.max(2, (usableH - segGap * (EQ_SEGMENTS - 1)) / EQ_SEGMENTS);

      for (let b = 0; b < EQ_BANDS; b++) {
        const fLow = minF * Math.pow(maxF / minF, b / EQ_BANDS);
        const fHigh = minF * Math.pow(maxF / minF, (b + 1) / EQ_BANDS);
        const fCenter = Math.sqrt(fLow * fHigh);

        let target = 0;

        if (analyser && hasAudio) {
          const binLow = Math.max(1, Math.floor((fLow * fftSize) / sampleRate));
          const binHigh = Math.min(
            freqData.length - 1,
            Math.max(binLow, Math.ceil((fHigh * fftSize) / sampleRate))
          );
          let peakByte = 0;
          for (let bin = binLow; bin <= binHigh; bin++) {
            if (freqData[bin] > peakByte) peakByte = freqData[bin];
          }
          // Gentle high-frequency presence tilt so piano/harpsichord upper partials read clearly
          const presenceLift = 1 + (b / EQ_BANDS) * 0.45;
          target = Math.min(1, Math.pow((peakByte / 255) * presenceLift, 0.85));
        }

        // Immediate harmonic attack shimmer when user presses key while MP3 decodes/triggers
        if (activeRef.current && target < 0.25) {
          let synthHarm = 0;
          const richness = instRef.current === 'harpsichord' ? 6 : instRef.current === 'organ' ? 5 : 4;
          for (let h = 1; h <= richness; h++) {
            const hf = f0 * h;
            const distOct = Math.abs(Math.log2(fCenter / hf));
            if (distOct < 0.22) {
              const weight = 1 / Math.pow(h, instRef.current === 'strings' ? 0.85 : 0.72);
              synthHarm = Math.max(synthHarm, (1 - distOct / 0.22) * weight * 0.85);
            }
          }
          target = Math.max(target, synthHarm);
        }

        // Smooth studio ballistic attack/decay per band
        if (target > levels[b]) {
          levels[b] += (target - levels[b]) * (1 - Math.exp(-dt * 28));
        } else {
          levels[b] *= Math.exp(-dt * 7.5);
        }
        const cur = Math.min(1, Math.max(0, levels[b]));

        // Peak-hold dot mechanics
        if (cur >= peaks[b]) {
          peaks[b] = cur;
          peakHoldTimers[b] = 0.22;
        } else if (peakHoldTimers[b] > 0) {
          peakHoldTimers[b] -= dt;
        } else {
          peaks[b] = Math.max(cur, peaks[b] - dt * 1.15);
        }

        const x = padX + b * bandW + (bandW - barW) * 0.5;
        const litSegs = Math.round(cur * EQ_SEGMENTS);

        for (let s = 0; s < EQ_SEGMENTS; s++) {
          const y = H - padY - (s + 1) * segH - s * segGap;
          const isLit = s < litSegs;

          if (!isLit) {
            ctx.fillStyle = 'rgba(226, 168, 86, 0.10)';
          } else if (s >= EQ_SEGMENTS - 1) {
            ctx.fillStyle = '#FEF3C7';
          } else if (s >= EQ_SEGMENTS - 3) {
            ctx.fillStyle = '#FACC15';
          } else if (s >= 2) {
            ctx.fillStyle = '#E2A856';
          } else {
            ctx.fillStyle = '#B45309';
          }

          ctx.beginPath();
          ctx.roundRect(x, y, barW, segH, 1);
          ctx.fill();
        }

        // Peak hold glowing cap line when energy > 0.04
        if (peaks[b] > 0.06) {
          const peakSegIdx = Math.min(EQ_SEGMENTS - 1, Math.floor(peaks[b] * EQ_SEGMENTS));
          const py = H - padY - (peakSegIdx + 1) * segH - peakSegIdx * segGap;
          ctx.fillStyle = '#FEF9C3';
          ctx.fillRect(x, Math.max(2, py - 1), barW, 1.8);
        }
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`h-[44px] shrink-0 rounded-md border border-[#E2A856]/22 bg-[#080705]/95 shadow-[inset_0_1px_6px_rgba(0,0,0,0.85)] ${className}`}
    />
  );
}

interface PianoKey {
  note: string;
  labelRu: string;
  sciLabel: string;
  freq: number;
  isBlack: boolean;
}

const INSTRUMENTS: { id: InstrumentType; label: string; shortLabel: string }[] = [
  { id: 'piano', label: 'Акустическое пианино', shortLabel: 'Пианино' },
  { id: 'strings', label: 'Струнные', shortLabel: 'Струнные' },
  { id: 'harpsichord', label: 'Клавесин', shortLabel: 'Клавесин' },
  { id: 'organ', label: 'Орган', shortLabel: 'Орган' },
];

const PIANO_KEYS_HIGH: PianoKey[] = [
  { note: 'C4', labelRu: 'До', sciLabel: 'c1', freq: 261.63, isBlack: false },
  { note: 'C#4', labelRu: 'До♯', sciLabel: 'c#1', freq: 277.18, isBlack: true },
  { note: 'D4', labelRu: 'Ре', sciLabel: 'd1', freq: 293.66, isBlack: false },
  { note: 'D#4', labelRu: 'Ми♭', sciLabel: 'eb1', freq: 311.13, isBlack: true },
  { note: 'E4', labelRu: 'Ми', sciLabel: 'e1', freq: 329.63, isBlack: false },
  { note: 'F4', labelRu: 'Фа', sciLabel: 'f1', freq: 349.23, isBlack: false },
  { note: 'F#4', labelRu: 'Фа♯', sciLabel: 'f#1', freq: 369.99, isBlack: true },
  { note: 'G4', labelRu: 'Соль', sciLabel: 'g1', freq: 392.0, isBlack: false },
  { note: 'G#4', labelRu: 'Соль♯', sciLabel: 'g#1', freq: 415.3, isBlack: true },
  { note: 'A4', labelRu: 'Ля', sciLabel: 'a1', freq: 440.0, isBlack: false },
  { note: 'A#4', labelRu: 'Си♭', sciLabel: 'bb1', freq: 466.16, isBlack: true },
  { note: 'B4', labelRu: 'Си', sciLabel: 'h1', freq: 493.88, isBlack: false },
  { note: 'C5', labelRu: 'До', sciLabel: 'c2', freq: 523.25, isBlack: false },
];

const PIANO_KEYS_LOW: PianoKey[] = [
  { note: 'F2', labelRu: 'Фа', sciLabel: 'F', freq: 87.31, isBlack: false },
  { note: 'F#2', labelRu: 'Фа♯', sciLabel: 'F#', freq: 92.5, isBlack: true },
  { note: 'G2', labelRu: 'Соль', sciLabel: 'G', freq: 98.0, isBlack: false },
  { note: 'G#2', labelRu: 'Соль♯', sciLabel: 'G#', freq: 103.83, isBlack: true },
  { note: 'A2', labelRu: 'Ля', sciLabel: 'A', freq: 110.0, isBlack: false },
  { note: 'A#2', labelRu: 'Си♭', sciLabel: 'B', freq: 116.54, isBlack: true },
  { note: 'B2', labelRu: 'Си', sciLabel: 'H', freq: 123.47, isBlack: false },
  { note: 'C3', labelRu: 'До', sciLabel: 'c', freq: 130.81, isBlack: false },
  { note: 'C#3', labelRu: 'До♯', sciLabel: 'c#', freq: 138.59, isBlack: true },
  { note: 'D3', labelRu: 'Ре', sciLabel: 'd', freq: 146.83, isBlack: false },
  { note: 'D#3', labelRu: 'Ми♭', sciLabel: 'eb', freq: 155.56, isBlack: true },
  { note: 'E3', labelRu: 'Ми', sciLabel: 'e', freq: 164.81, isBlack: false },
  { note: 'F3', labelRu: 'Фа', sciLabel: 'f', freq: 174.61, isBlack: false },
  { note: 'G3', labelRu: 'Соль', sciLabel: 'g', freq: 196.0, isBlack: false },
  { note: 'A3', labelRu: 'Ля', sciLabel: 'a', freq: 220.0, isBlack: false },
];

// 10 classic 5-note sequences + 5 extended 7-note sequences (High Register c1-c2)
const WARMUP_PATTERNS_HIGH: string[][] = [
  ['C4', 'E4', 'G4', 'E4', 'C4'],
  ['C4', 'D4', 'E4', 'F4', 'G4'],
  ['G4', 'F4', 'E4', 'D4', 'C4'],
  ['C4', 'F4', 'A4', 'F4', 'C4'],
  ['D4', 'F#4', 'A4', 'F#4', 'D4'],
  ['E4', 'G#4', 'B4', 'G#4', 'E4'],
  ['C4', 'E4', 'C4', 'G4', 'C4'],
  ['F4', 'A4', 'C5', 'A4', 'F4'],
  ['A4', 'G4', 'E4', 'D4', 'C4'],
  ['C4', 'D4', 'F4', 'G4', 'A4'],
  ['C4', 'D4', 'E4', 'F4', 'G4', 'F4', 'E4'],
  ['C4', 'E4', 'G4', 'C5', 'G4', 'E4', 'C4'],
  ['D4', 'E4', 'F#4', 'A4', 'F#4', 'E4', 'D4'],
  ['G4', 'A4', 'B4', 'C5', 'B4', 'A4', 'G4'],
  ['C4', 'E4', 'F4', 'G4', 'A4', 'G4', 'C4'],
];

// 10 classic 5-note sequences + 5 extended 7-note sequences (Low Register F-a)
const WARMUP_PATTERNS_LOW: string[][] = [
  ['F2', 'A2', 'C3', 'A2', 'F2'],
  ['A2', 'B2', 'C3', 'D3', 'E3'],
  ['E3', 'D3', 'C3', 'B2', 'A2'],
  ['G2', 'B2', 'D3', 'B2', 'G2'],
  ['C3', 'E3', 'G3', 'E3', 'C3'],
  ['F2', 'G2', 'A2', 'C3', 'D3'],
  ['A2', 'C#3', 'E3', 'C#3', 'A2'],
  ['D3', 'F3', 'A3', 'F3', 'D3'],
  ['G2', 'C3', 'E3', 'C3', 'G2'],
  ['A2', 'C3', 'D3', 'E3', 'A3'],
  ['F2', 'G2', 'A2', 'C3', 'D3', 'C3', 'A2'],
  ['A2', 'C#3', 'E3', 'A3', 'E3', 'C#3', 'A2'],
  ['C3', 'D3', 'E3', 'F3', 'G3', 'F3', 'C3'],
  ['G2', 'A2', 'B2', 'D3', 'B2', 'A2', 'G2'],
  ['A2', 'B2', 'C3', 'E3', 'G3', 'E3', 'A2'],
];

const SHORT_VOICE_NAMES: Record<string, string> = {
  Сопрано: 'Сопрано',
  Меццо: 'Меццо',
  Контральто: 'Контральто',
  Тенор: 'Тенор',
  Баритон: 'Баритон',
  Бас: 'Бас',
};

type ChallengePhase = 'idle' | 'demo' | 'practice' | 'completed';
type PatternLengthFilter = 'all' | '5' | '7';

export function VocalPiano({ standalone = false, onExit }: { standalone?: boolean; onExit?: () => void } = {}) {
  const { ref, isVisible } = useReveal({ threshold: 0.08 });
  const [registerMode, setRegisterMode] = useState<'high' | 'low'>('high');
  const [instrument, setInstrument] = useState<InstrumentType>('piano');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('mezzo');
  const [activeNote, setActiveNote] = useState<string | null>(null);
  const [lastKeyInfo, setLastKeyInfo] = useState<PianoKey | null>(null);

  // Secondary synth rack state (accessible in the slide-up drawer)
  const [rackOpen, setRackOpen] = useState(false);
  const [volume, setVolume] = useState(0.8);
  const [transpose, setTranspose] = useState(0);
  const [warmupBpm, setWarmupBpm] = useState(70);
  const [patternLenFilter, setPatternLenFilter] = useState<PatternLengthFilter>('all');
  const [showScaleDots, setShowScaleDots] = useState(true);

  const [phase, setPhase] = useState<ChallengePhase>('idle');
  const [patternIdx, setPatternIdx] = useState<number>(0);
  const [demoStepIdx, setDemoStepIdx] = useState<number>(-1);
  const [userStepIdx, setUserStepIdx] = useState<number>(0);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(Boolean(onExit));
  const [pianoGuideOpen, setPianoGuideOpen] = useState(false);
  const [useLauncherMode, setUseLauncherMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  const openedWithNativeFsRef = useRef(false);
  const warmupTimersRef = useRef<number[]>([]);
  const activeTimeoutRef = useRef<number>(0);

  const getFsEl = () => {
    if (typeof document === 'undefined') return null;
    const doc = document as Document & { webkitFullscreenElement?: Element | null };
    return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  };

  const enterNativeFullscreen = useCallback(async () => {
    try {
      const root = document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
      };
      if (root.requestFullscreen) {
        await root.requestFullscreen();
      } else if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial on restricted browsers (e.g. iOS Safari)
    }
  }, []);

  const exitNativeFullscreen = useCallback(async () => {
    try {
      const doc = document as Document & { webkitExitFullscreen?: () => Promise<void> | void };
      if (!getFsEl()) return;
      if (doc.exitFullscreen) {
        await doc.exitFullscreen();
      } else if (doc.webkitExitFullscreen) {
        await doc.webkitExitFullscreen();
      }
    } catch {
      // Ignore exit error
    }
  }, []);

  const openModal = useCallback(
    (withNativeFullscreen = false) => {
      openedWithNativeFsRef.current = withNativeFullscreen;
      setIsModalOpen(true);
      if (withNativeFullscreen) {
        void enterNativeFullscreen();
      }
    },
    [enterNativeFullscreen]
  );

  const closeModal = useCallback(() => {
    openedWithNativeFsRef.current = false;
    void exitNativeFullscreen();
    setIsModalOpen(false);
    onExit?.();
  }, [exitNativeFullscreen, onExit]);

  useEffect(() => {
    const syncFs = () => {
      const fsActive = Boolean(getFsEl());
      // If browser native fullscreen was exited via system Back/Esc, close modal in 1 step too
      if (!fsActive && openedWithNativeFsRef.current) {
        openedWithNativeFsRef.current = false;
        setIsModalOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    return () => {
      document.removeEventListener('fullscreenchange', syncFs);
      document.removeEventListener('webkitfullscreenchange', syncFs);
    };
  }, []);

  useEffect(() => {
    const syncViewportMode = () => {
      setUseLauncherMode(window.innerWidth < 768);
    };

    window.addEventListener('resize', syncViewportMode, { passive: true });
    window.addEventListener('orientationchange', syncViewportMode);
    return () => {
      window.removeEventListener('resize', syncViewportMode);
      window.removeEventListener('orientationchange', syncViewportMode);
    };
  }, []);

  useScrollLock(isModalOpen || pianoGuideOpen);

  useEffect(() => {
    if (!isModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !pianoGuideOpen) closeModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isModalOpen, pianoGuideOpen, closeModal]);

  useEffect(() => {
    if (!pianoGuideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPianoGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [pianoGuideOpen]);

  const keys = registerMode === 'high' ? PIANO_KEYS_HIGH : PIANO_KEYS_LOW;
  const whiteKeys = useMemo(() => keys.filter((k) => !k.isBlack), [keys]);

  const patterns = useMemo(() => {
    const base = registerMode === 'high' ? WARMUP_PATTERNS_HIGH : WARMUP_PATTERNS_LOW;
    if (patternLenFilter === '5') return base.filter((seq) => seq.length === 5);
    if (patternLenFilter === '7') return base.filter((seq) => seq.length === 7);
    return base;
  }, [registerMode, patternLenFilter]);

  const activeSequenceNotes = patterns[patternIdx % patterns.length];
  const selectedProfile = VOICE_TYPES.find((v) => v.id === selectedProfileId) ?? VOICE_TYPES[1];
  const selectedProfileIdx = Math.max(
    0,
    VOICE_TYPES.findIndex((v) => v.id === selectedProfileId)
  );
  const activeInstrumentIdx = Math.max(
    0,
    INSTRUMENTS.findIndex((i) => i.id === instrument)
  );
  const activeInstrumentMeta = INSTRUMENTS[activeInstrumentIdx] ?? INSTRUMENTS[0];

  const getTransposedFreq = useCallback(
    (baseFreq: number) => baseFreq * Math.pow(2, transpose / 12),
    [transpose]
  );

  const keyLookup = useCallback(
    (noteCode: string) => keys.find((k) => k.note === noteCode),
    [keys]
  );

  useEffect(() => {
    if (!isVisible) return;
    preloadInstrument(instrument).catch(() => {});
  }, [isVisible, instrument]);

  const clearTimers = useCallback(() => {
    warmupTimersRef.current.forEach((id) => window.clearTimeout(id));
    warmupTimersRef.current = [];
  }, []);

  useEffect(() => {
    const stopDemoOnHide = () => {
      if (document.hidden) {
        clearTimers();
        setDemoStepIdx(-1);
        setPhase((p) => (p === 'demo' ? 'idle' : p));
      }
    };
    document.addEventListener('visibilitychange', stopDemoOnHide);
    return () => document.removeEventListener('visibilitychange', stopDemoOnHide);
  }, [clearTimers]);

  const resetWarmup = useCallback(() => {
    clearTimers();
    setPhase('idle');
    setDemoStepIdx(-1);
    setUserStepIdx(0);
    setWrongFlash(false);
  }, [clearTimers]);

  const triggerKeyVisual = useCallback((noteCode: string, highlightMs = 680) => {
    if (activeTimeoutRef.current) {
      window.clearTimeout(activeTimeoutRef.current);
    }
    setActiveNote(noteCode);
    activeTimeoutRef.current = window.setTimeout(() => {
      setActiveNote((prev) => (prev === noteCode ? null : prev));
    }, highlightMs);
  }, []);

  const handleUserPressKey = useCallback(
    (key: PianoKey) => {
      playInstrumentSample(getTransposedFreq(key.freq), instrument, 1.5, volume).catch(() => {});
      setLastKeyInfo(key);
      triggerKeyVisual(key.note, 460);

      if (phase === 'practice') {
        const expectedNote = activeSequenceNotes[userStepIdx];
        if (key.note === expectedNote) {
          const nextStep = userStepIdx + 1;
          setUserStepIdx(nextStep);
          setWrongFlash(false);
          if (nextStep >= activeSequenceNotes.length) {
            setPhase('completed');
          }
        } else {
          setWrongFlash(true);
          window.setTimeout(() => setWrongFlash(false), 380);
        }
      }
    },
    [
      getTransposedFreq,
      instrument,
      volume,
      phase,
      activeSequenceNotes,
      userStepIdx,
      triggerKeyVisual,
    ]
  );

  const startDemoSequence = useCallback(
    async (seqIndex: number) => {
      await preloadInstrument(instrument).catch(() => {});
      clearTimers();

      const seq = patterns[seqIndex % patterns.length];
      setPatternIdx(seqIndex % patterns.length);
      setPhase('demo');
      setDemoStepIdx(-1);
      setUserStepIdx(0);
      setWrongFlash(false);

      const noteStepMs = Math.round(60000 / Math.max(48, Math.min(125, warmupBpm)));
      seq.forEach((noteCode, idx) => {
        const targetKey = keys.find((k) => k.note === noteCode);
        if (!targetKey) return;
        const timer = window.setTimeout(() => {
          setDemoStepIdx(idx);
          setLastKeyInfo(targetKey);
          playInstrumentSample(
            getTransposedFreq(targetKey.freq),
            instrument,
            Math.max(0.75, (noteStepMs / 1000) * 1.45),
            volume
          ).catch(() => {});
          triggerKeyVisual(targetKey.note, Math.max(380, noteStepMs - 80));

          if (idx === seq.length - 1) {
            const switchTimer = window.setTimeout(() => {
              setDemoStepIdx(-1);
              setPhase('practice');
            }, noteStepMs + 60);
            warmupTimersRef.current.push(switchTimer);
          }
        }, 220 + idx * noteStepMs);
        warmupTimersRef.current.push(timer);
      });
    },
    [
      clearTimers,
      instrument,
      keys,
      patterns,
      warmupBpm,
      volume,
      getTransposedFreq,
      triggerKeyVisual,
    ]
  );

  const playWarmupChallenge = () => {
    const nextIdx =
      patterns.length > 1
        ? (patternIdx + 1 + Math.floor(Math.random() * (patterns.length - 1))) % patterns.length
        : 0;
    startDemoSequence(nextIdx);
  };

  const replayCurrentWarmup = () => {
    startDemoSequence(patternIdx);
  };

  useEffect(() => {
    return () => {
      clearTimers();
      if (activeTimeoutRef.current) window.clearTimeout(activeTimeoutRef.current);
    };
  }, [clearTimers]);

  const handleSelectVoiceProfile = (id: string, gender: 'female' | 'male') => {
    setSelectedProfileId(id);
    const nextReg = gender === 'male' ? 'low' : 'high';
    if (nextReg !== registerMode) {
      setRegisterMode(nextReg);
      resetWarmup();
    }
  };

  const handleProfileIndexChange = (idx: number) => {
    const clamped = Math.max(0, Math.min(VOICE_TYPES.length - 1, idx));
    const target = VOICE_TYPES[clamped];
    if (target) {
      handleSelectVoiceProfile(target.id, target.gender);
    }
  };

  const handleSwitchRegister = (mode: 'high' | 'low') => {
    if (mode !== registerMode) {
      setRegisterMode(mode);
      resetWarmup();
    }
  };

  const handleResetControls = () => {
    setVolume(0.8);
    setTranspose(0);
    setWarmupBpm(70);
    setPatternLenFilter('all');
    setShowScaleDots(true);
    resetWarmup();
  };

  const voiceSteps = useMemo(
    () =>
      VOICE_TYPES.slice(0, 6).map((vt, idx) => ({
        value: idx,
        label: SHORT_VOICE_NAMES[vt.name] ?? vt.name.slice(0, 5),
      })),
    []
  );

  const instrumentSteps = useMemo(
    () =>
      INSTRUMENTS.map((inst, idx) => ({
        value: idx,
        label: inst.shortLabel,
      })),
    []
  );

  // Clean upward drawer on desktop page; full-height scrollable overlay inside modal landscape view
  const renderRackDrawer = (inModal: boolean) => (
    <div
      aria-hidden={!rackOpen}
      inert={!rackOpen ? true : undefined}
      className={
        inModal
          ? `custom-scrollbar absolute inset-x-1 top-1 z-40 max-h-[calc(100%-8px)] overflow-y-auto overscroll-contain transition-all duration-200 sm:inset-x-2 sm:top-2 sm:max-h-[calc(100%-16px)] ${
              rackOpen
                ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                : 'pointer-events-none -translate-y-2 scale-[0.98] opacity-0'
            }`
          : `absolute bottom-full left-0 right-0 z-30 mb-2.5 origin-bottom transition-all duration-200 ${
              rackOpen
                ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                : 'pointer-events-none translate-y-2 scale-[0.98] opacity-0'
            }`
      }
    >
      <div
        className={`rounded-xl border bg-gradient-to-b from-[#1E1B18] to-[#141311] p-3 sm:p-3.5 text-zinc-200 max-md:[&_button]:min-h-11 ${
          inModal
            ? 'border-[#E2A856]/45 shadow-[0_18px_50px_rgba(0,0,0,0.92)]'
            : 'border-[#35302A] shadow-[0_-12px_36px_rgba(0,0,0,0.65)]'
        }`}
      >
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#2C2823] pb-2 max-sm:sticky max-sm:top-0 max-sm:z-10 max-sm:bg-[#1E1B18] max-sm:py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="h-2 w-2 shrink-0 rounded-[2px] bg-[#E2A856] shadow-[0_0_6px_#E2A856]" />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-300">
              RACK · Тонкая настройка и пресеты
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0 max-sm:w-full max-sm:[&>button]:flex-1 max-sm:[&>button]:justify-center">
            <button
              type="button"
              onClick={handleResetControls}
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#332E28] bg-[#181614] px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-300 hover:border-[#E2A856]/55 hover:text-[#E2A856] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Сброс</span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                setRackOpen(false);
              }}
              aria-label="Закрыть меню пульта"
              title="Закрыть пульт"
              className="inline-flex h-7 items-center gap-1 rounded-md border border-[#E2A856]/65 bg-[#2A2217] px-2.5 text-[10px] font-bold uppercase tracking-wider text-[#FEF3C7] shadow-sm transition-colors hover:bg-[#E2A856] hover:text-zinc-950 cursor-pointer"
            >
              <X className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Закрыть</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1fr)_auto_auto]">
          {/* Section A: Quick Voice & Instrument Pads (full voice names without truncations) */}
          <div className="space-y-2.5 rounded-lg border border-[#2B2723] bg-[#0F0E0D] p-2.5 sm:p-3">
            <div>
              <div className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Профиль голоса
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                {VOICE_TYPES.slice(0, 6).map((vt, idx) => {
                  const active = idx === selectedProfileIdx;
                  return (
                    <HardwareLedSwitch
                      key={vt.id}
                      label={vt.name}
                      active={active}
                      onClick={() => handleProfileIndexChange(idx)}
                      title={`${vt.name} (${vt.rangeLabel})`}
                      className="justify-start px-2.5 py-1.5"
                    />
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Тембр инструмента
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {INSTRUMENTS.map((inst) => (
                  <HardwareLedSwitch
                    key={inst.id}
                    label={inst.shortLabel}
                    active={instrument === inst.id}
                    onClick={() => setInstrument(inst.id)}
                    title={inst.label}
                    className="justify-start px-2.5 py-1.5"
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Section B: Tempo & Transpose Knobs */}
          <div className="flex items-center justify-around gap-4 rounded-lg border border-[#2B2723] bg-[#0F0E0D] px-3.5 py-2.5">
            <HardwareKnob
              label="ТЕМП"
              valueText={`${warmupBpm} BPM`}
              value={warmupBpm}
              min={52}
              max={116}
              step={2}
              onChange={setWarmupBpm}
              size={44}
            />
            <HardwareKnob
              label="СДВИГ"
              valueText={transpose > 0 ? `+${transpose}` : `${transpose}`}
              value={transpose}
              min={-3}
              max={3}
              step={1}
              steps={[-3, -2, -1, 0, 1, 2, 3].map((v) => ({
                value: v,
                label: v > 0 ? `+${v}` : `${v}`,
              }))}
              onChange={setTranspose}
              size={44}
            />
          </div>

          {/* Section C: Narrow Vertical Column for Pattern Length & Keyboard Scale Dots */}
          <div className="flex flex-col justify-between gap-2.5 rounded-lg border border-[#2B2723] bg-[#0F0E0D] p-2.5 md:w-[144px]">
            <div>
              <div className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Длина распевки ({patterns.length})
              </div>
              <div className="grid grid-cols-3 gap-1 md:grid-cols-1">
                {(
                  [
                    { id: 'all', label: 'Все' },
                    { id: '5', label: '5 нот' },
                    { id: '7', label: '7 нот' },
                  ] as const
                ).map((opt) => (
                  <HardwareLedSwitch
                    key={opt.id}
                    label={opt.label}
                    active={patternLenFilter === opt.id}
                    onClick={() => {
                      setPatternLenFilter(opt.id);
                      setPatternIdx(0);
                    }}
                    className="justify-start"
                  />
                ))}
              </div>
            </div>

            <div className="border-t border-[#24201C] pt-2">
              <div className="mb-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-zinc-500">
                Метки нот
              </div>
              <HardwareLedSwitch
                label={showScaleDots ? 'ВКЛ' : 'ВЫКЛ'}
                active={showScaleDots}
                onClick={() => setShowScaleDots((v) => !v)}
                className="w-full justify-between"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPianoConsole = (inModal: boolean) => (
    <div
      className={`piano-console relative rounded-xl border border-[#342F29] bg-[#151412] text-zinc-100 shadow-2xl ${
        inModal ? 'flex min-h-0 flex-1 flex-col' : 'mt-6'
      }`}
    >
      {/* Upward Slide-Out Hardware Rack Drawer */}
      {renderRackDrawer(inModal)}

      {/* MAIN HARDWARE CONSOLE: Left Knobs | CENTERED LCD SCREEN | Right Tone/Warmup/Rack */}
      <div
        className={`piano-console-panel border-b border-[#2C2823] bg-gradient-to-b from-[#1E1C19] to-[#151412] ${
          inModal
            ? 'rounded-t-xl px-2 py-1.5 sm:px-3 sm:py-2'
            : 'rounded-t-xl px-3 py-2.5 sm:px-4 sm:py-3'
        }`}
      >
        <div
          className={`flex flex-col gap-2 min-[560px]:grid min-[560px]:grid-cols-[auto_minmax(0,1fr)_auto] min-[560px]:items-center ${
            inModal ? 'min-[560px]:gap-2 lg:gap-3' : 'min-[560px]:gap-2.5 lg:gap-4'
          }`}
        >
          {/* LEFT SECTION: 2 Compact VST Knobs (Голос + Громкость) + Octave Rocker */}
          <div
            className={`flex items-center justify-center rounded-lg border border-[#2B2723] bg-[#11100F] shadow-inner ${
              inModal ? 'gap-1.5 px-1.5 py-1 lg:gap-3 lg:px-3 lg:py-2' : 'gap-2.5 px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2'
            }`}
          >
            <div className="min-w-[58px] lg:min-w-[66px] flex justify-center">
              <HardwareKnob
                label="ГОЛОС"
                valueText={voiceSteps[selectedProfileIdx]?.label ?? 'Меццо'}
                value={selectedProfileIdx}
                min={0}
                max={voiceSteps.length - 1}
                step={1}
                steps={voiceSteps}
                onChange={(v) => handleProfileIndexChange(Math.round(v))}
                size={inModal ? 34 : 42}
              />
            </div>

            <HardwareKnob
              label="ГРОМК."
              valueText={`${Math.round(volume * 100)}%`}
              value={Math.round(volume * 100)}
              min={15}
              max={100}
              step={1}
              onChange={(v) => setVolume(v / 100)}
              size={inModal ? 34 : 42}
            />

            <div className="h-8 lg:h-10 w-px bg-[#2B2723]" />

            <div className="flex flex-col items-center gap-0.5 lg:gap-1">
              <span className="text-[8.5px] lg:text-[9px] font-bold uppercase tracking-[0.12em] text-zinc-400">
                ОКТАВА
              </span>
              <button
                type="button"
                onClick={() => handleSwitchRegister(registerMode === 'high' ? 'low' : 'high')}
                title="Переключить регистр клавиатуры"
                className={`flex flex-col items-center justify-center rounded-md border border-[#38332C] bg-[#181614] font-mono text-center transition-colors hover:border-[#E2A856]/60 cursor-pointer ${
                  inModal ? 'h-[32px] w-10 lg:h-[38px] lg:w-12' : 'h-[36px] w-11 sm:h-[38px] sm:w-12'
                }`}
              >
                <span className="text-[8px] font-bold uppercase leading-none text-zinc-500">
                  {registerMode === 'high' ? 'ВЫС' : 'НИЗ'}
                </span>
                <span className="mt-0.5 text-[10px] lg:text-[10.5px] font-bold leading-none text-[#E2A856]">
                  {registerMode === 'high' ? 'c1-c2' : 'F-a'}
                </span>
              </button>
            </div>
          </div>

          {/* CENTER SCREEN (Strictly Centered VST Oscilloscope & Warmup Sequencer Display) */}
          <div
            className={`relative flex w-full min-w-0 flex-col justify-between overflow-hidden rounded-lg border border-[#3B342B] bg-[#0D0B09] shadow-[inset_0_2px_16px_rgba(0,0,0,0.95)] font-mono ${
              inModal ? 'min-h-[60px] sm:min-h-[72px] px-2 py-1.5 lg:min-h-[96px] lg:px-3.5 lg:py-2.5' : 'min-h-[82px] sm:min-h-[96px] px-3 py-2 sm:px-3.5 sm:py-2.5'
            }`}
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(226,168,86,0.045) 1px, transparent 1px), linear-gradient(to bottom, rgba(226,168,86,0.045) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
          >
            {/* Top LCD Micro Status Bar */}
            <div className="relative z-10 flex items-center justify-between gap-2 border-b border-[#E2A856]/20 pb-1 text-[10px] sm:text-[11px] lg:text-xs">
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <span
                  className={`h-2 w-2 shrink-0 rounded-[2px] ${
                    activeNote || phase === 'demo'
                      ? 'bg-[#FACC15] shadow-[0_0_8px_#FACC15]'
                      : 'bg-[#E2A856]/55'
                  }`}
                />
                <span className="shrink-0 font-bold uppercase tracking-wider text-zinc-200">
                  {activeInstrumentMeta.shortLabel}
                </span>
                <span className="shrink-0 text-zinc-600">/</span>
                <span className="truncate font-semibold text-[#E2A856]">{selectedProfile.name}</span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 text-[10px] text-zinc-400">
                {transpose !== 0 && (
                  <span className="rounded bg-[#E2A856]/18 px-1.5 py-0.5 font-bold text-[#FDE68A]">
                    {transpose > 0 ? `+${transpose}` : transpose} ст
                  </span>
                )}
                <span>{warmupBpm} BPM</span>
              </div>
            </div>

            {/* Main Centered Readout + VST Acoustic Curve */}
            <div className="relative z-10 flex flex-1 items-center justify-between gap-2.5 pt-1.5 min-w-0">
              {phase === 'idle' ? (
                <>
                  <div className="flex min-w-0 flex-1 items-baseline gap-1.5 sm:gap-2 truncate">
                    {lastKeyInfo ? (
                      <>
                        <span className="text-lg sm:text-xl lg:text-3xl font-extrabold tracking-tight text-[#FACC15] whitespace-nowrap">
                          {lastKeyInfo.labelRu}
                        </span>
                        <span className="text-[11px] sm:text-sm lg:text-base font-bold text-zinc-300 whitespace-nowrap">
                          ({lastKeyInfo.sciLabel})
                        </span>
                        <span className="text-[10.5px] sm:text-xs lg:text-sm font-semibold text-[#E2A856]/85 whitespace-nowrap">
                          {Math.round(getTransposedFreq(lastKeyInfo.freq))} Гц
                        </span>
                      </>
                    ) : (
                      <span className="truncate text-[10.5px] sm:text-xs lg:text-sm font-medium text-zinc-400">
                        Жмите клавишу или «Распевка»
                      </span>
                    )}
                  </div>

                  {/* Live 20-Band Studio LED Equalizer (Hidden below 940px in modal so note text never clips on phones) */}
                  <PianoEqualizer
                    isActive={Boolean(activeNote)}
                    freqHz={lastKeyInfo ? getTransposedFreq(lastKeyInfo.freq) : 220}
                    instrument={instrument}
                    className={
                      inModal
                        ? 'hidden [@media(min-width:940px)]:block w-[112px] xl:w-[168px]'
                        : 'hidden lg:block w-[156px] xl:w-[172px]'
                    }
                  />
                </>
              ) : (
                <div className="flex w-full items-center gap-2.5">
                  <div className="hidden sm:flex shrink-0 flex-col leading-tight">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#FACC15]">
                      {phase === 'demo'
                        ? 'СЛУШАЙТЕ'
                        : phase === 'completed'
                          ? 'БРАВО!'
                          : 'ПОЙТЕ / ЖМИТЕ'}
                    </span>
                    <span className="text-[11px] font-bold text-zinc-300">
                      {phase === 'completed'
                        ? `${activeSequenceNotes.length}/${activeSequenceNotes.length} OK`
                        : phase === 'practice'
                          ? `${userStepIdx}/${activeSequenceNotes.length}`
                          : `${demoStepIdx + 1}/${activeSequenceNotes.length}`}
                    </span>
                  </div>

                  {/* Horizontal Warmup Step Matrix */}
                  <div
                    className="grid flex-1 gap-1"
                    style={{
                      gridTemplateColumns: `repeat(${activeSequenceNotes.length}, minmax(0, 1fr))`,
                    }}
                  >
                    {activeSequenceNotes.map((noteCode, idx) => {
                      const k = keyLookup(noteCode);
                      const isMatched =
                        phase === 'completed' || (phase === 'practice' && idx < userStepIdx);
                      const isDemoActive = phase === 'demo' && idx === demoStepIdx;
                      const isCurrentTarget = phase === 'practice' && idx === userStepIdx;

                      return (
                        <div
                          key={`${noteCode}-${idx}`}
                          className={`flex flex-col items-center justify-center rounded border py-1 text-center transition-all duration-150 ${
                            isMatched
                              ? 'border-[#E2A856] bg-[#E2A856]/22 text-[#FEF3C7]'
                              : isDemoActive
                                ? 'scale-105 border-[#FACC15] bg-[#FACC15]/28 text-white shadow-[0_0_12px_rgba(250,204,21,0.45)]'
                                : isCurrentTarget
                                  ? `border-[#D97706] bg-[#D97706]/20 text-amber-200 ${
                                      wrongFlash ? 'animate-pulse border-rose-500 text-rose-400' : ''
                                    }`
                                  : 'border-[#2A2622] bg-[#141210] text-zinc-500'
                          }`}
                        >
                          <div className="flex items-center justify-center gap-0.5">
                            {isMatched && <Check className="h-3 w-3 shrink-0" />}
                            <span className="text-xs sm:text-sm font-bold leading-none">
                              {k?.labelRu ?? noteCode}
                            </span>
                          </div>
                          <span className="mt-0.5 text-[9px] opacity-85">
                            {k?.sciLabel ?? ''}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT SECTION: 1 Tone Knob + Start Warmup Trigger + Slide-Up Rack Button */}
          <div
            className={`flex items-center justify-center rounded-lg border border-[#2B2723] bg-[#11100F] shadow-inner ${
              inModal ? 'gap-1.5 px-1.5 py-1 lg:gap-3 lg:px-3 lg:py-2' : 'gap-2.5 px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2'
            }`}
          >
            <HardwareKnob
              label="ТЕМБР"
              valueText={activeInstrumentMeta.shortLabel}
              value={activeInstrumentIdx}
              min={0}
              max={INSTRUMENTS.length - 1}
              step={1}
              steps={instrumentSteps}
              onChange={(v) => {
                const idx = Math.max(0, Math.min(INSTRUMENTS.length - 1, Math.round(v)));
                setInstrument(INSTRUMENTS[idx].id);
              }}
              size={inModal ? 34 : 42}
            />

            <div className="h-8 lg:h-10 w-px bg-[#2B2723]" />

            <div className={`flex items-center ${inModal ? 'gap-1 sm:gap-1.5' : 'gap-1.5'}`}>
              {phase !== 'idle' && (
                <button
                  type="button"
                  onClick={replayCurrentWarmup}
                  disabled={phase === 'demo'}
                  title="Повторить распевку"
                  aria-label="Повторить распевку"
                  className={`inline-flex items-center justify-center rounded-md border border-[#38332C] bg-[#1A1714] text-[#E2A856] transition-colors hover:border-[#E2A856]/65 disabled:opacity-45 cursor-pointer ${
                    inModal ? 'h-[42px] w-7 lg:h-[52px] lg:w-8' : 'h-[50px] w-8'
                  }`}
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={playWarmupChallenge}
                disabled={phase === 'demo'}
                className={`inline-flex flex-col items-center justify-center gap-0.5 lg:gap-1 rounded-md border border-[#E2A856]/65 bg-gradient-to-b from-[#3B2E1E] to-[#261D12] font-bold uppercase tracking-wider text-[#FEF3C7] shadow-[0_0_12px_rgba(226,168,86,0.22)] transition-all hover:border-[#FACC15] hover:brightness-110 disabled:opacity-60 cursor-pointer ${
                  inModal ? 'h-[42px] px-2 text-[9.5px] sm:px-2.5 lg:h-[52px] lg:px-3 lg:text-[11px]' : 'h-[50px] px-2.5 sm:px-3 text-[10.5px] sm:text-[11px]'
                }`}
              >
                <Play className="h-3 w-3 lg:h-3.5 lg:w-3.5 fill-[#FACC15] text-[#FACC15]" />
                <span>{phase === 'demo' ? 'Играет' : phase === 'idle' ? 'Распевка' : 'Другая'}</span>
              </button>

              <button
                type="button"
                onClick={() => setRackOpen((v) => !v)}
                aria-expanded={rackOpen}
                title="Открыть / скрыть верхнее меню настроек"
                className={`inline-flex flex-col items-center justify-center gap-0.5 lg:gap-1 rounded-md border text-[9.5px] lg:text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                  inModal ? 'h-[42px] px-1.5 sm:px-2 lg:h-[52px] lg:px-2.5' : 'h-[50px] px-2 sm:px-2.5'
                } ${
                  rackOpen
                    ? 'border-[#E2A856] bg-[#2D2418] text-[#FEF3C7]'
                    : 'border-[#332E28] bg-[#181614] text-zinc-300 hover:border-[#4D4438] hover:text-white'
                }`}
              >
                <ChevronUp
                  className={`h-3 w-3 lg:h-3.5 lg:w-3.5 transition-transform duration-200 ${
                    rackOpen ? 'rotate-180 text-[#FACC15]' : 'text-zinc-400'
                  }`}
                />
                <span>Пульт</span>
              </button>

              <button
                type="button"
                onClick={() => setPianoGuideOpen(true)}
                title="Справка по вокальному пианино"
                aria-label="Справка по вокальному пианино"
                className={`inline-flex items-center justify-center rounded-md border border-[#332E28] bg-[#181614] text-zinc-300 transition-colors hover:border-[#E2A856]/60 hover:text-[#E2A856] cursor-pointer ${
                  inModal ? 'h-11 w-11 lg:h-[52px] lg:w-9' : 'h-[50px] w-8'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              </button>

              {!inModal && (
                <button
                  type="button"
                  onClick={() => openModal(false)}
                  title="Во весь экран"
                  aria-label="Развернуть пианино во весь экран"
                  aria-pressed={isModalOpen}
                  className="inline-flex h-[50px] w-8 items-center justify-center rounded-md border border-[#E2A856]/55 bg-[#241E15] text-[#E2A856] transition-colors hover:border-[#FACC15] hover:bg-[#31281B] cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </button>
              )}

              {inModal && !rackOpen && (
                <button
                  type="button"
                  onClick={closeModal}
                  title="Закрыть пианино"
                  aria-label="Закрыть пианино"
                  className="inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/20 bg-[#1B1815] text-zinc-100 transition-colors hover:border-rose-400/70 hover:text-rose-300 lg:h-[52px] lg:w-9 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Clean Contrast Piano Keyboard Directly Under Main Hardware Console */}
      <div
        className={`relative ${inModal ? 'flex-1 min-h-[160px] touch-pan-x' : ''} overflow-x-auto rounded-b-xl bg-[#090807] p-1.5 sm:p-2 custom-scrollbar`}
      >
        <div
          className={`piano-keybed relative flex w-full select-none ${
            inModal ? 'h-full min-h-[160px] min-w-0' : 'h-[clamp(185px,44dvh,280px)] min-w-[560px]'
          }`}
        >
          {whiteKeys.map((wKey) => {
            const isPressed = activeNote === wKey.note;
            const isHighlighted = showScaleDots && selectedProfile.pianoNotes.includes(wKey.note);

            const wIdx = keys.findIndex((k) => k.note === wKey.note);
            const nextKey = keys[wIdx + 1];
            const hasBlackAfter = nextKey && nextKey.isBlack;

            return (
              <div key={wKey.note} className="relative flex-1">
                <button
                  type="button"
                  onPointerDown={(event) => { if (event.button === 0) handleUserPressKey(wKey); }}
                  onClick={(event) => { if (event.detail === 0) handleUserPressKey(wKey); }}
                  aria-label={`Нота ${wKey.labelRu} (${wKey.sciLabel})`}
                  className={`group relative flex h-full w-[calc(100%-3px)] origin-top flex-col items-center justify-end rounded-b-lg pb-2 sm:pb-3 transition-[transform,background-color,border-color,box-shadow] duration-100 cursor-pointer ${
                    isPressed
                      ? 'scale-y-[0.992] border-b-[2px] border-[#B45309] bg-gradient-to-b from-[#FEF9C3] via-[#FDE68A] to-[#E2A856] text-zinc-950 shadow-[inset_0_4px_10px_rgba(180,83,9,0.28),0_0_24px_rgba(226,168,86,0.75)] z-10'
                      : isHighlighted
                        ? 'border-b-[5px] border-[#D9B675] bg-gradient-to-b from-[#FDFBF6] to-[#FAF0D7] text-zinc-900 hover:to-[#F6E4BD]'
                        : 'border-b-[5px] border-zinc-300 bg-[#FAF7F2] text-zinc-800 hover:bg-white'
                  }`}
                >
                  {isHighlighted && !isPressed && (
                    <span className="mb-1 h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-[2px] bg-[#D97706] shadow-[0_0_5px_rgba(217,119,6,0.65)]" />
                  )}
                  <span className="text-[11px] sm:text-base font-extrabold leading-none tracking-tight">
                    {wKey.labelRu}
                  </span>
                  <span className="mt-0.5 text-[9px] sm:text-xs font-semibold text-zinc-500">
                    {wKey.sciLabel}
                  </span>
                </button>

                {hasBlackAfter && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      if (e.button === 0) handleUserPressKey(nextKey);
                    }}
                    onClick={(event) => { if (event.detail === 0) handleUserPressKey(nextKey); }}
                    aria-label={`Нота ${nextKey.labelRu} (${nextKey.sciLabel})`}
                    className={`absolute -right-[32%] top-0 z-20 flex h-[58%] w-[62%] origin-top flex-col items-center justify-end rounded-b-md pb-1.5 sm:pb-2 transition-[transform,background-color,border-color,box-shadow] duration-100 cursor-pointer ${
                      activeNote === nextKey.note
                        ? 'scale-y-[0.985] border-b-[2px] border-[#92400E] bg-gradient-to-b from-[#FDE68A] to-[#D97706] text-zinc-950 shadow-[inset_0_3px_8px_rgba(120,53,15,0.35),0_0_20px_rgba(245,158,11,0.85)]'
                        : 'border-b-[4px] border-black bg-[#1A1816] text-zinc-200 hover:bg-[#27231F]'
                    }`}
                  >
                    <span className="text-[9px] sm:text-xs font-bold leading-none">
                      {nextKey.labelRu}
                    </span>
                    <span className="mt-0.5 text-[8px] sm:text-[10px] opacity-70">
                      {nextKey.sciLabel}
                    </span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const pianoModal =
    isModalOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Вокальное пианино — полноэкранный режим"
            className="fixed inset-0 z-[100] flex touch-none items-center justify-center overflow-hidden overscroll-none bg-black/92 p-0 lg:p-4 lg:backdrop-blur-md"
          >
            <div className="piano-modal-shell animate-modal-enter relative flex h-dvh w-screen flex-col overflow-hidden bg-[#121110] p-1 shadow-2xl sm:p-2 lg:w-full lg:max-w-6xl lg:rounded-2xl lg:border lg:border-[#38332C] lg:p-3">
              <div className="hidden max-sm:portrait:flex items-center justify-center gap-1.5 pb-1 text-[11px] font-medium text-[#FEF3C7]/90">
                <RotateCw className="h-3 w-3 shrink-0 text-[#E2A856]" />
                <span>Поверните экран горизонтально для широкой клавиатуры</span>
              </div>

              {renderPianoConsole(true)}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <section
      id="vocal-piano"
      className={standalone ? 'relative z-20 py-4 sm:py-6' : 'relative z-20 py-14 sm:py-20 lg:py-24'}
    >
      <div ref={ref} hidden={Boolean(onExit)} className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
        <div
          className={`relative rounded-3xl border p-4 sm:p-7 lg:p-8 ${
            standalone
              ? 'border-white/12 bg-[#141724] text-zinc-100 shadow-2xl'
              : `reveal-scale border-zinc-900/10 bg-[#F2EDE6]/92 dark:border-white/10 dark:bg-[#16151C]/95 ${
                  isVisible ? 'is-visible' : ''
                }`
          }`}
        >
          {/* Section Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="max-w-3xl">
              <p className="inline-flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.18em] text-[#B45309] dark:text-[#E2A856]">
                <AnimPianoKeysIcon className="h-4 w-4" />
                <span>Интерактивный тренажёр слуха</span>
              </p>
              <h2
                className={`mt-2 font-serif text-2xl font-semibold leading-tight sm:text-4xl ${
                  standalone ? 'text-white' : 'text-zinc-900 dark:text-[#F5F3EF]'
                }`}
              >
                Вокальное пианино для распевки и настройки слуха
              </h2>
              <p
                className={`mt-2 text-sm leading-relaxed sm:text-base ${
                  standalone ? 'text-zinc-300' : 'text-zinc-600 dark:text-zinc-300'
                }`}
              >
                Выберите свой тип голоса и тембр, крутите ручки пульта и пойте распевки под живой аккомпанемент — верхний пульт раскроет тонкие настройки темпа и транспозиции.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPianoGuideOpen(true)}
              aria-label="Справка по вокальному пианино"
              title="Справка по вокальному пианино"
              className={`mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors cursor-pointer ${
                standalone
                  ? 'border-white/15 bg-white/[0.04] text-zinc-300 hover:border-[#E2A856]/60 hover:bg-[#E2A856]/12 hover:text-[#E2A856]'
                  : 'border-zinc-900/12 bg-white/65 text-zinc-700 hover:border-[#B45309]/45 hover:text-[#B45309] dark:border-white/12 dark:bg-white/[0.04] dark:text-zinc-300 dark:hover:border-[#E2A856]/55 dark:hover:text-[#E2A856]'
              }`}
            >
              <HelpCircle className="h-4 w-4" />
            </button>
          </div>

          {useLauncherMode ? (
            /* Mobile / Compact-Landscape Launcher Card (stays visible when scrolling horizontally on phones!) */
            <div className="mt-5">
              <div
                className={`rounded-2xl border p-4 ${
                  standalone
                    ? 'border-[#E2A856]/30 bg-[#0B0E17]'
                    : 'border-[#B45309]/25 bg-[#FAF8F5]/90 dark:border-[#E2A856]/25 dark:bg-[#0D0C10]/85'
                }`}
              >
                <p
                  className={`text-xs leading-relaxed ${
                    standalone ? 'text-zinc-300' : 'text-zinc-600 dark:text-zinc-300'
                  }`}
                >
                  Пианино открывается в отдельном полноэкранном окне — в горизонтальном положении телефона все клавиши и управление помещаются целиком.
                </p>
                <div className="mt-3.5 flex justify-start">
                  <button
                    type="button"
                    onClick={() => openModal(true)}
                    className={`btn-sheen inline-flex w-full sm:w-auto items-center justify-center rounded-full px-7 py-3 text-sm font-semibold shadow-sm transition-all cursor-pointer ${
                      standalone
                        ? 'bg-[#E2A856] text-[#0D0C10] hover:bg-[#F3C884]'
                        : 'bg-[#B45309] text-white hover:bg-[#9A4407] dark:bg-[#E2A856] dark:text-[#0D0C10] dark:hover:bg-[#F3C884]'
                    }`}
                  >
                    <span className="text-center leading-tight">Открыть вокальное пианино</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Desktop / Full-Tablet Embedded Piano (overflow stays visible so rack slides upward cleanly!) */
            <div className="relative">{renderPianoConsole(false)}</div>
          )}
        </div>
      </div>

      {pianoModal}

      {pianoGuideOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="vocal-piano-guide-title"
            className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 p-2.5 sm:p-5 backdrop-blur-md"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPianoGuideOpen(false);
            }}
          >
            <div className="flex max-h-[90dvh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#12131A] text-zinc-100 shadow-2xl sm:rounded-3xl">
              {/* Pinned Header with Always-Visible Close Button */}
              <div className="shrink-0 flex items-center justify-between gap-3 border-b border-white/10 bg-[#181A23] px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E2A856]/35 bg-[#E2A856]/12 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#E2A856]">
                    <HelpCircle className="h-3 w-3" />
                    <span>Инструкция</span>
                  </div>
                  <h2
                    id="vocal-piano-guide-title"
                    className="mt-1 font-serif text-lg font-semibold leading-snug text-white sm:text-2xl"
                  >
                    Как заниматься на вокальном пианино
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setPianoGuideOpen(false)}
                  aria-label="Закрыть инструкцию"
                  title="Закрыть инструкцию"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-zinc-200 transition-colors hover:border-[#E2A856]/60 hover:bg-white/12 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Inset Scrollable Body */}
              <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 space-y-4 text-[13.5px] sm:text-sm leading-relaxed text-zinc-200">
                <div className="rounded-2xl border border-white/10 bg-[#171923] p-4">
                  <h3 className="text-sm font-bold text-[#E2A856]">
                    1. Тип голоса и удобная октава (ГОЛОС / ОКТАВА)
                  </h3>
                  <p className="mt-1.5 text-zinc-300">
                    Поверните или нажмите на ручку <b>ГОЛОС</b>, чтобы выбрать ваш тип голоса (от Сопрано до Баса). Пианино автоматически подставит комфортную октаву (C4–F5 для женских и C3–F4 для мужских голосов), а золотистые точки на клавишах отметят ваш рабочий диапазон.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#171923] p-4">
                  <h3 className="text-sm font-bold text-[#E2A856]">
                    2. Распевка «Слушай и повторяй» (▶ Распевка)
                  </h3>
                  <p className="mt-1.5 text-zinc-300">
                    Нажмите <b>▶ Распевка</b> — инструмент проиграет короткую вокальную попевку и подсветит нужные ноты. Пропойте её голосом и повторите нажатием на клавиши, чтобы тренировать точность интонирования и музыкальную память.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#171923] p-4">
                  <h3 className="text-sm font-bold text-[#E2A856]">
                    3. Тембр, громкость и дополнительный Пульт
                  </h3>
                  <p className="mt-1.5 text-zinc-300">
                    Ручка <b>ТЕМБР</b> переключает звучание между акустическим пианино, струнными, клавесином и органом. Нажмите кнопку <b>Пульт</b> справа вверху консоли, чтобы настроить темп распевки (BPM), сдвинуть тональность по полутонам (±6), выбрать длину фразы (5 или 7 нот) и управлять подсказками на клавишах.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-[#171923] p-4">
                  <h3 className="text-sm font-bold text-[#E2A856]">
                    4. Клавиатура компьютера и мобильный режим
                  </h3>
                  <p className="mt-1.5 text-zinc-300">
                    На компьютере можно играть клавишами <b>A–L</b> и <b>W–P</b>. На смартфоне пианино открывается в полноэкранном режиме — при горизонтальном повороте экрана все клавиши и управление помещаются целиком.
                  </p>
                </div>
              </div>

              {/* Pinned Footer */}
              <div className="shrink-0 flex items-center justify-end border-t border-white/10 bg-[#181A23] px-4 py-3 sm:px-6">
                <button
                  type="button"
                  onClick={() => setPianoGuideOpen(false)}
                  className="rounded-full bg-[#E2A856] px-5 py-2 text-xs sm:text-sm font-semibold text-zinc-950 transition-colors hover:bg-[#F3C884] cursor-pointer"
                >
                  Понятно, к тренажёру
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
