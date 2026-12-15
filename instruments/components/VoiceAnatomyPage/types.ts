export type StudioTab =
  | 'modes'
  | 'folds'
  | 'larynx'
  | 'mouth'
  | 'speech'
  | 'anatomy'
  | 'layers';

export type AnatomyViewMode = 'atlas' | 'neon' | 'xray';

export type GlottisState = 'open' | 'closed' | 'vibrating';

export type VoiceType = 'man' | 'woman' | 'child';

export type StroboRate = 'slow' | 'fast' | 'off';

export type SpeakTempo = 'slow' | 'normal' | 'fast';

export type CameraFocus = 'general' | 'larynx' | 'profile' | 'top';

export type AnatomyGroupId = 'tract' | 'larynx' | 'respiration';

export type AnatomyLayerKey =
  | 'larynx'
  | 'lungs_diaphragm'
  | 'tongue_palate'
  | 'lips'
  | 'teeth_jaw'
  | 'nasal'
  | 'neck_muscles'
  | 'skull'
  | 'cervical_spine'
  | 'thoracic_spine'
  | 'discs'
  | 'ribcage'
  | 'skin'
  | 'airway'
  | 'cutaway';

export interface AnatomyStructureDef {
  id: string;
  chipLabel: string;
  label: string;
  description: string;
  color: string;
  emissiveHex: number;
  group: AnatomyGroupId;
  layer: AnatomyLayerKey;
  visibleLayers?: AnatomyLayerKey[];
  nodes: string[];
  focusCamera?: CameraFocus;
  anchorLocal?: [number, number, number];
}

export interface PedagogyPresetDef {
  id: string;
  label: string;
  description: string;
  patch: Partial<VoiceAnatomyState>;
}

export interface VowelTarget {
  id: string;
  symbol: string;
  shortLabel: string;
  hint: string;
  description: string;
  f1: number;
  f2: number;
  f3: number;
  tongueX: number;
  tongueY: number;
  jawOpen: number;
  lipRound: number;
}

export type ConsonantPlace = 'labial' | 'dental' | 'velar';

export interface ConsonantTarget {
  id: string;
  symbol: string;
  place: ConsonantPlace;
  voiced: boolean;
  nasal: boolean;
  fricative?: boolean;
  closureTarget: 'lips' | 'alveolar' | 'velar';
  description: string;
  tongueX: number;
  tongueY: number;
  lipClose: number;
}

export interface VoiceAnatomyState {
  activeTab: StudioTab;
  activePresetId: string | null;
  viewMode: AnatomyViewMode;
  cameraFocus: CameraFocus;
  layers: Record<AnatomyLayerKey, boolean>;
  // Vocal Folds & Breathing
  glottis: GlottisState;
  pitchHz: number;
  voiceType: VoiceType;
  subglotticPressure: number; // 2..24 cmH2O
  foldClosure: number; // 10..100 %
  foldThickness: number; // 15..100 %
  breathiness: number; // 0..1
  vibratoDepth: number; // 0..80 cents
  volume: number; // 0..1
  stroboRate: StroboRate;
  soundOn: boolean;
  // Larynx & Throat
  larynxHeight: number; // -10..10 mm
  twang: number; // 0..100 %
  falseFolds: number; // 0..100 %
  pharynxWidth: number; // 10..100 %
  // Mouth, Vowels & Consonants
  activeVowelId: string;
  vowelF1: number;
  vowelF2: number;
  vowelF3: number;
  tongueX: number; // 0..1
  tongueY: number; // 0..1
  jawOpen: number; // 0..1
  lipRound: number; // -0.6..1
  velumLowered: number; // 0..1
  activeConsonantId: string | null;
  consonantPhase: number;
}

export interface ComputedAnatomyMetrics {
  twangScore: number; // 0..100 (Звонкость)
  loadScore: number; // 0..100 (Нагрузка)
  loadStatus: 'safe' | 'moderate' | 'high';
  mechanismLabel: string;
  noteLabel: string;
}

export interface ComputedDynamicFormants {
  f1: number;
  f2: number;
  f3: number;
  f4: number;
  fn: number;
  twangBoost: number;
  nasality: number;
}
