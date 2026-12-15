import type {
  AnatomyGroupId,
  AnatomyLayerKey,
  AnatomyStructureDef,
  AnatomyViewMode,
  ComputedAnatomyMetrics,
  ComputedDynamicFormants,
  ConsonantTarget,
  PedagogyPresetDef,
  VoiceAnatomyState,
  VoiceType,
  VowelTarget,
} from './types';

export const VIEW_MODE_OPTIONS: { id: AnatomyViewMode; label: string }[] = [
  { id: 'atlas', label: 'Анатомия' },
  { id: 'neon', label: 'Сетка' },
  { id: 'xray', label: 'Просвет' },
];

export const ANATOMY_GROUPS: { id: AnatomyGroupId; title: string }[] = [
  { id: 'tract', title: 'Верхний тракт и рот' },
  { id: 'larynx', title: 'Гортань и связки' },
  { id: 'respiration', title: 'Дыхание и каркас' },
];

export const LAYER_CONTROLS: { key: AnatomyLayerKey; label: string; group: string; dotColor: string }[] = [
  { key: 'larynx', label: 'Гортань и связки', group: 'Органы', dotColor: '#38bdf8' },
  { key: 'lungs_diaphragm', label: 'Лёгкие, бронхи и диафрагма', group: 'Органы', dotColor: '#10b981' },
  { key: 'tongue_palate', label: 'Язык, мягкое нёбо и глотка', group: 'Органы', dotColor: '#fb7185' },
  { key: 'lips', label: 'Губы', group: 'Органы', dotColor: '#f472b6' },
  { key: 'teeth_jaw', label: 'Зубы, твёрдое нёбо и челюсть', group: 'Органы', dotColor: '#e2d9c5' },
  { key: 'nasal', label: 'Носовая полость', group: 'Органы', dotColor: '#facc15' },
  { key: 'cervical_spine', label: 'Шейные позвонки (C1–C7)', group: 'Скелет', dotColor: '#d9d2c2' },
  { key: 'thoracic_spine', label: 'Грудные позвонки (T1–T12)', group: 'Скелет', dotColor: '#a8a29e' },
  { key: 'discs', label: 'Межпозвоночные диски', group: 'Скелет', dotColor: '#60a5fa' },
  { key: 'skull', label: 'Череп', group: 'Скелет', dotColor: '#94a3b8' },
  { key: 'ribcage', label: 'Грудная клетка и рёбра', group: 'Скелет', dotColor: '#cbd5e1' },
  { key: 'neck_muscles', label: 'Мышцы шеи (подвеска)', group: 'Вид', dotColor: '#fb923c' },
  { key: 'skin', label: 'Контур тела и кожи', group: 'Вид', dotColor: '#5ea2e8' },
  { key: 'airway', label: 'Поток воздуха', group: 'Вид', dotColor: '#38bdf8' },
  { key: 'cutaway', label: 'Сагиттальный разрез', group: 'Вид', dotColor: '#7dd3fc' },
];

export const ANATOMY_STRUCTURES: AnatomyStructureDef[] = [
  {
    id: 'nasal',
    chipLabel: 'Нос',
    label: 'Носовая полость и перегородка',
    description:
      'Парные носовые ходы с раковинами, перегородкой и решетчатой костью. При опускании мягкого нёба включают носовой резонанс и проводят дыхательный поток.',
    color: '#facc15',
    emissiveHex: 0xfacc15,
    group: 'tract',
    layer: 'nasal',
    nodes: ['Nasal_cavity'],
    focusCamera: 'profile',
    anchorLocal: [-0.02, 1.04, 1.66],
  },
  {
    id: 'maxilla-palate',
    chipLabel: 'Твёрдое нёбо',
    label: 'Твёрдое нёбо и верхняя челюсть',
    description:
      'Костный купол свода рта — опора передних гласных [и, е] и отражатель высокочастотных гармоник (звонкости) голоса.',
    color: '#fb923c',
    emissiveHex: 0xfb923c,
    group: 'tract',
    layer: 'teeth_jaw',
    nodes: ['Maxilla_palate'],
    focusCamera: 'profile',
    anchorLocal: [-0.02, 0.78, 1.48],
  },
  {
    id: 'soft-palate',
    chipLabel: 'Мягкое нёбо',
    label: 'Мягкое нёбо и язычок (увула)',
    description:
      'Подвижная мышечная занавеска: приподнимается на чистых гласных и смычных (п, т, к), опускается на носовых (м, н), открывая вход в нос.',
    color: '#c084fc',
    emissiveHex: 0xc084fc,
    group: 'tract',
    layer: 'tongue_palate',
    nodes: ['Soft_palate', 'Uvula'],
    focusCamera: 'profile',
    anchorLocal: [-0.02, 0.72, 1.05],
  },
  {
    id: 'lips',
    chipLabel: 'Губы',
    label: 'Губы',
    description:
      'Передний край резонатора: смычка губ рождает [п, б, м], округление («у», «о», «ю») удлиняет тракт и понижает все форманты.',
    color: '#f472b6',
    emissiveHex: 0xf472b6,
    group: 'tract',
    layer: 'lips',
    nodes: ['Lips'],
    focusCamera: 'profile',
    anchorLocal: [-0.02, 0.56, 1.84],
  },
  {
    id: 'teeth',
    chipLabel: 'Зубы',
    label: 'Зубы и дёсны',
    description:
      'Верхние резцы и альвеолярный край служат точкой опоры кончика языка для зубных согласных [т, д, н, с, з].',
    color: '#f8fafc',
    emissiveHex: 0xe2e8f0,
    group: 'tract',
    layer: 'teeth_jaw',
    nodes: ['Teeth_upper', 'Teeth_lower', 'Gingiva_upper', 'Gingiva_lower'],
    focusCamera: 'profile',
    anchorLocal: [-0.05, 0.58, 1.72],
  },
  {
    id: 'tongue',
    chipLabel: 'Язык',
    label: 'Язык и его мышцы',
    description:
      'Главный артикулятор: высота и продвижение тела языка формируют гласные (F1 и F2), а кончик и спинка — преграды для согласных.',
    color: '#fb7185',
    emissiveHex: 0xfb7185,
    group: 'tract',
    layer: 'tongue_palate',
    nodes: ['Tongue', 'Tongue_muscles'],
    focusCamera: 'profile',
    anchorLocal: [-0.02, 0.48, 1.44],
  },
  {
    id: 'mandible',
    chipLabel: 'Челюсть',
    label: 'Нижняя челюсть',
    description:
      'Свободно опускается на височно-нижнечелюстном суставе, раскрывая ротовый рупор и повышая первую форманту F1.',
    color: '#e2d9c5',
    emissiveHex: 0xd6d3d1,
    group: 'tract',
    layer: 'teeth_jaw',
    nodes: ['Mandible'],
    focusCamera: 'profile',
    anchorLocal: [-0.14, 0.34, 1.54],
  },
  {
    id: 'pharynx',
    chipLabel: 'Глотка',
    label: 'Глотка',
    description:
      'Мышечный резонаторный канал от мягкого нёба до гортани. Расширение «зевком» даёт тёплое, глубокое оперное звучание.',
    color: '#38bdf8',
    emissiveHex: 0x38bdf8,
    group: 'tract',
    layer: 'tongue_palate',
    nodes: ['Pharynx'],
    focusCamera: 'profile',
    anchorLocal: [-0.02, 0.36, 1.04],
  },
  {
    id: 'hyoid',
    chipLabel: 'Подъязычная',
    label: 'Подъязычная кость',
    description:
      'U-образная плавающая кость, связывающая язык, глотку и гортань в единую подвижную подвесную систему.',
    color: '#fde68a',
    emissiveHex: 0xfde68a,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Hyoid_bone'],
    focusCamera: 'larynx',
    anchorLocal: [-0.04, 0.31, 1.2],
  },
  {
    id: 'epiglottis',
    chipLabel: 'Надгортанник',
    label: 'Надгортанник',
    description:
      'Эластичный лепесток над входом в гортань. Сближение надгортанника с черпалами (твэнг) резко усиливает яркость голоса в области 2.5–3 кГц.',
    color: '#f59e0b',
    emissiveHex: 0xf59e0b,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Epiglottis'],
    focusCamera: 'larynx',
    anchorLocal: [-0.02, 0.24, 1.12],
  },
  {
    id: 'larynx',
    chipLabel: 'Гортань',
    label: 'Гортань',
    description:
      'Клапан и генератор тона между глоткой и трахеей: щитовидный, перстневидный и черпаловидные хрящи держат голосовые складки; мелкие мышцы их разводят, смыкают и натягивают.',
    color: '#38bdf8',
    emissiveHex: 0x38bdf8,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Larynx_membranes', 'Thyroarytenoid_aryepiglottic'],
    focusCamera: 'larynx',
    anchorLocal: [-0.05, 0.14, 1.18],
  },
  {
    id: 'thyroid-cartilage',
    chipLabel: 'Щитовидный хрящ',
    label: 'Щитовидный хрящ («кадык»)',
    description:
      'Передний щит гортани. Наклон щитовидного хряща вперёд растягивает голосовые складки, позволяя петь высокие ноты без напряжения (режим Cry).',
    color: '#7dd3fc',
    emissiveHex: 0x7dd3fc,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Thyroid_cartilage'],
    focusCamera: 'larynx',
    anchorLocal: [-0.04, 0.12, 1.22],
  },
  {
    id: 'cricoid-cartilage',
    chipLabel: 'Перстневидный',
    label: 'Перстневидный хрящ',
    description:
      'Прочное кольцо основания гортани поверх трахеи — точка опоры для черпаловидных хрящей и наклона щитовидного хряща.',
    color: '#60a5fa',
    emissiveHex: 0x60a5fa,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Cricoid_cartilage'],
    focusCamera: 'larynx',
    anchorLocal: [-0.03, -0.04, 1.05],
  },
  {
    id: 'vocal-folds',
    chipLabel: 'Голосовые складки',
    label: 'Голосовые складки',
    description:
      'Голосовая связка, мышца (vocalis) и слизистая. Под давлением воздуха вибрируют с частотой основного тона f₀, формируя грудной или головной звук.',
    color: '#fde047',
    emissiveHex: 0xfde047,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Vocal_fold_left', 'Vocal_fold_right'],
    focusCamera: 'top',
    anchorLocal: [-0.02, 0.04, 1.08],
  },
  {
    id: 'arytenoids',
    chipLabel: 'Черпаловидные',
    label: 'Черпаловидные хрящи',
    description:
      'Парные поворотные хрящи сзади гортани: сводят складки при фонации и разводят их широким треугольником на вдохе.',
    color: '#93c5fd',
    emissiveHex: 0x93c5fd,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Arytenoid_left', 'Arytenoid_right', 'Corniculate_cuneiform'],
    focusCamera: 'top',
    anchorLocal: [-0.04, 0.07, 0.99],
  },
  {
    id: 'larynx-muscles',
    chipLabel: 'Мышцы гортани',
    label: 'Внутренние мышцы гортани',
    description:
      'Размыкатели (задние перстнечерпаловидные), смыкатели и перстнещитовидные мышцы — управляют открытием щели, плотностью смыкания и высотой ноты.',
    color: '#fb7185',
    emissiveHex: 0xfb7185,
    group: 'larynx',
    layer: 'larynx',
    nodes: ['Glottal_openers', 'Glottal_closers', 'Cricothyroid_muscle'],
    focusCamera: 'larynx',
    anchorLocal: [-0.08, -0.05, 1.02],
  },
  {
    id: 'neck-muscles',
    chipLabel: 'Подвеска шеи',
    label: 'Мышцы подвески гортани',
    description:
      'Над- и подподъязычные мышцы стабилизируют и смещают гортань вверх/вниз; их избыточный тонус создаёт вокальный «зажим».',
    color: '#fb923c',
    emissiveHex: 0xfb923c,
    group: 'larynx',
    layer: 'neck_muscles',
    nodes: ['Neck_suspension'],
    focusCamera: 'general',
    anchorLocal: [-0.14, -0.25, 1.15],
  },
  {
    id: 'trachea',
    chipLabel: 'Трахея',
    label: 'Трахея',
    description:
      'Воздуховодная трубка из хрящевых полуколец — подаёт воздушный столб из лёгких к голосовым складкам и опускается вместе с гортанью.',
    color: '#2dd4bf',
    emissiveHex: 0x2dd4bf,
    group: 'respiration',
    layer: 'larynx',
    nodes: ['Trachea'],
    focusCamera: 'general',
    anchorLocal: [-0.02, -0.55, 0.94],
  },
  {
    id: 'bronchi',
    chipLabel: 'Бронхи',
    label: 'Главные и сегментарные бронхи',
    description:
      'Разветвлённая система дыхательных путей, собирающая воздух из правого и левого лёгкого в трахею.',
    color: '#14b8a6',
    emissiveHex: 0x14b8a6,
    group: 'respiration',
    layer: 'lungs_diaphragm',
    nodes: ['Bronchi'],
    focusCamera: 'general',
    anchorLocal: [-0.36, -1.45, 0.96],
  },
  {
    id: 'lungs',
    chipLabel: 'Лёгкие',
    label: 'Правое и левое лёгкое',
    description:
      'Главный воздушный резервуар певца: мягко расширяется на вдохе и контролируемо дозирует подсвязочное давление на выдохе.',
    color: '#10b981',
    emissiveHex: 0x10b981,
    group: 'respiration',
    layer: 'lungs_diaphragm',
    nodes: ['Lung_left', 'Lung_right'],
    focusCamera: 'general',
    anchorLocal: [-0.62, -1.55, 1.05],
  },
  {
    id: 'diaphragm',
    chipLabel: 'Диафрагма',
    label: 'Диафрагма',
    description:
      'Куполообразная дыхательная мышца вокальной опоры: на вдохе опускается, создавая объём, а при пении плавно тормозит быстрый выдох.',
    color: '#34d399',
    emissiveHex: 0x34d399,
    group: 'respiration',
    layer: 'lungs_diaphragm',
    nodes: ['Diaphragm'],
    focusCamera: 'general',
    anchorLocal: [-0.52, -2.55, 1.05],
  },
  {
    id: 'spine',
    chipLabel: 'Позвоночник',
    label: 'Позвоночник и межпозвоночные диски',
    description:
      'Шейный (C1–C7) и грудной (T1–T12) отделы сразу за стенкой глотки и трахеей. Ровная шея без запроса головы вверх освобождает гортань.',
    color: '#94a3b8',
    emissiveHex: 0x94a3b8,
    group: 'respiration',
    layer: 'cervical_spine',
    visibleLayers: ['cervical_spine', 'thoracic_spine', 'discs'],
    nodes: ['Cervical_spine', 'Cervical_discs', 'Thoracic_spine', 'Thoracic_discs'],
    focusCamera: 'general',
    anchorLocal: [-0.04, -0.35, 0.55],
  },
];

export const PEDAGOGY_PRESETS: PedagogyPresetDef[] = [
  {
    id: 'neutral',
    label: 'Спокойный режим',
    description:
      'Сбалансированное смыкание складок, нейтральное положение гортани и ровное подсвязочное давление без перегрузки.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 220,
      larynxHeight: 0,
      twang: 18,
      falseFolds: 18,
      velumLowered: 0.05,
      pharynxWidth: 46,
      subglotticPressure: 10,
      foldClosure: 58,
      foldThickness: 58,
      breathiness: 0.1,
      vibratoDepth: 26,
    },
  },
  {
    id: 'breathing',
    label: 'Свободное дыхание',
    description:
      'Голосовые складки мягко разведены задними мышцами: свободный цикл вдоха и выдоха через нос и лёгкие без фонации.',
    patch: {
      glottis: 'open',
      pitchHz: 140,
      larynxHeight: -1,
      twang: 6,
      falseFolds: 6,
      velumLowered: 0.65,
      pharynxWidth: 64,
      subglotticPressure: 8,
      foldClosure: 12,
      foldThickness: 40,
      breathiness: 0.45,
      vibratoDepth: 0,
    },
  },
  {
    id: 'cry',
    label: 'Режим плача (Cry)',
    description:
      'Щитовидный хрящ мягко наклоняется вперёд, гортань чуть опущена, связки эластично утончаются — лёгкость и полётность верхних нот.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 310,
      larynxHeight: -3.5,
      twang: 28,
      falseFolds: 12,
      velumLowered: 0.06,
      pharynxWidth: 68,
      subglotticPressure: 11,
      foldClosure: 52,
      foldThickness: 44,
      breathiness: 0.08,
      vibratoDepth: 34,
    },
  },
  {
    id: 'twang',
    label: 'Твэнг (Звонкость)',
    description:
      'Умеренное сужение надгортанника фокусирует спектр на 2.5–3 кГц и даёт мощный яркий звук без пережима связок.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 262,
      larynxHeight: 2.5,
      twang: 80,
      falseFolds: 14,
      velumLowered: 0.12,
      pharynxWidth: 40,
      subglotticPressure: 13,
      foldClosure: 68,
      foldThickness: 52,
      breathiness: 0.05,
      vibratoDepth: 22,
    },
  },
  {
    id: 'belting',
    label: 'Бэлтинг',
    description:
      'Высокая плотность смыкания и толстая масса складок при высокой опоре диафрагмы и выраженной звонкости.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 330,
      larynxHeight: 3.5,
      twang: 74,
      falseFolds: 34,
      velumLowered: 0.02,
      pharynxWidth: 36,
      subglotticPressure: 19,
      foldClosure: 88,
      foldThickness: 80,
      breathiness: 0.04,
      vibratoDepth: 18,
    },
  },
  {
    id: 'falsetto',
    label: 'Фальцет',
    description:
      'Вибрируют тонкие края складок при неполном смыкании и мягком дыхании — лёгкий воздушный головной тембр.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 392,
      larynxHeight: 0.5,
      twang: 12,
      falseFolds: 10,
      velumLowered: 0.1,
      pharynxWidth: 55,
      subglotticPressure: 7,
      foldClosure: 32,
      foldThickness: 22,
      breathiness: 0.36,
      vibratoDepth: 36,
    },
  },
  {
    id: 'opera',
    label: 'Оперное звучание',
    description:
      'Пониженная гортань, широкий глоточный «зевок» и высокая певческая форманта для глубокого объёмного звучания.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 294,
      larynxHeight: -6.0,
      twang: 56,
      falseFolds: 12,
      velumLowered: 0.0,
      pharynxWidth: 88,
      subglotticPressure: 16,
      foldClosure: 72,
      foldThickness: 66,
      breathiness: 0.06,
      vibratoDepth: 52,
    },
  },
  {
    id: 'breathy',
    label: 'Субтон / Придыхание',
    description:
      'Часть воздуха свободно просачивается через треугольную щель сзади, добавляя мягкое теплое придыхание.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 196,
      larynxHeight: -1.0,
      twang: 6,
      falseFolds: 10,
      velumLowered: 0.16,
      pharynxWidth: 52,
      subglotticPressure: 8,
      foldClosure: 24,
      foldThickness: 36,
      breathiness: 0.65,
      vibratoDepth: 24,
    },
  },
  {
    id: 'fry',
    label: 'Вокальный фрай',
    description:
      'Минимальное давление и расслабленные утолщённые связки — снимает горловой зажим перед распевкой.',
    patch: {
      glottis: 'vibrating',
      pitchHz: 96,
      larynxHeight: -1.5,
      twang: 18,
      falseFolds: 24,
      velumLowered: 0.04,
      pharynxWidth: 38,
      subglotticPressure: 4,
      foldClosure: 76,
      foldThickness: 92,
      breathiness: 0.08,
      vibratoDepth: 0,
    },
  },
];

export const VOWEL_TARGETS: VowelTarget[] = [
  {
    id: 'a',
    symbol: 'а [a]',
    shortLabel: 'А',
    hint: 'арфа',
    description: 'Язык лежит низко на дне рта, челюсть свободно опущена — максимальный F1 и открытый тембр.',
    f1: 750,
    f2: 1250,
    f3: 2500,
    tongueX: 0.45,
    tongueY: 0.12,
    jawOpen: 0.94,
    lipRound: 0.0,
  },
  {
    id: 'o',
    symbol: 'о [o]',
    shortLabel: 'О',
    hint: 'голос',
    description: 'Губы заметно округлены, корень языка приподнят сзади в сторону мягкого нёба.',
    f1: 430,
    f2: 810,
    f3: 2400,
    tongueX: 0.16,
    tongueY: 0.56,
    jawOpen: 0.42,
    lipRound: 0.82,
  },
  {
    id: 'u',
    symbol: 'у [u]',
    shortLabel: 'У',
    hint: 'утро',
    description: 'Губы вытянуты в трубочку, задняя спинка языка высоко поднята — минимум F1 и F2.',
    f1: 295,
    f2: 670,
    f3: 2340,
    tongueX: 0.1,
    tongueY: 0.88,
    jawOpen: 0.2,
    lipRound: 0.98,
  },
  {
    id: 'eh',
    symbol: 'э [ɛ]',
    shortLabel: 'Э',
    hint: 'это',
    description: 'Челюсть приоткрыта, передне-средняя часть языка умеренно приподнята.',
    f1: 550,
    f2: 1820,
    f3: 2620,
    tongueX: 0.72,
    tongueY: 0.42,
    jawOpen: 0.52,
    lipRound: -0.15,
  },
  {
    id: 'i',
    symbol: 'и [i]',
    shortLabel: 'И',
    hint: 'мир',
    description: 'Высокий передний подъём языка максимально приближается к твёрдому нёбу — низкий F1 и высокий F2.',
    f1: 280,
    f2: 2260,
    f3: 2980,
    tongueX: 0.92,
    tongueY: 0.92,
    jawOpen: 0.18,
    lipRound: -0.45,
  },
  {
    id: 'y',
    symbol: 'ы [ɨ]',
    shortLabel: 'Ы',
    hint: 'мысль',
    description: 'Высокий подъём средней части языка при нейтральных губах.',
    f1: 305,
    f2: 1560,
    f3: 2540,
    tongueX: 0.48,
    tongueY: 0.86,
    jawOpen: 0.24,
    lipRound: -0.1,
  },
  {
    id: 'e',
    symbol: 'е [e]',
    shortLabel: 'Е',
    hint: 'лес',
    description: 'Язык продвинут вперёд чуть ниже, чем на [и] — яркий сфокусированный тембр.',
    f1: 390,
    f2: 2040,
    f3: 2740,
    tongueX: 0.84,
    tongueY: 0.68,
    jawOpen: 0.34,
    lipRound: -0.25,
  },
  {
    id: 'aw',
    symbol: 'о шир. [ɔ]',
    shortLabel: 'Ɔ',
    hint: 'окно',
    description: 'Широкое открытое [о]: умеренное округление и более низкая позиция челюсти.',
    f1: 580,
    f2: 920,
    f3: 2450,
    tongueX: 0.22,
    tongueY: 0.34,
    jawOpen: 0.62,
    lipRound: 0.65,
  },
  {
    id: 'oe',
    symbol: 'ё [ø]',
    shortLabel: 'Ё',
    hint: 'мёд',
    description: 'Переднее положение языка как на [е] + округление губ как на [о].',
    f1: 435,
    f2: 1420,
    f3: 2220,
    tongueX: 0.78,
    tongueY: 0.66,
    jawOpen: 0.32,
    lipRound: 0.78,
  },
];

export const CONSONANT_TARGETS: ConsonantTarget[] = [
  {
    id: 'p',
    symbol: 'п',
    place: 'labial',
    voiced: false,
    nasal: false,
    closureTarget: 'lips',
    description: 'Глухой губно-губной взрывной. Губы плотно смыкаются и резко сбрасывают давление перед гласным.',
    tongueX: 0.45,
    tongueY: 0.25,
    lipClose: 1,
  },
  {
    id: 'b',
    symbol: 'б',
    place: 'labial',
    voiced: true,
    nasal: false,
    closureTarget: 'lips',
    description: 'Звонкий губно-губной взрывной. Складки вибрируют ещё во время смычки губ.',
    tongueX: 0.45,
    tongueY: 0.25,
    lipClose: 1,
  },
  {
    id: 'm',
    symbol: 'м',
    place: 'labial',
    voiced: true,
    nasal: true,
    closureTarget: 'lips',
    description: 'Носовой сонорный. Губы сомкнуты, но мягкое нёбо опускается, и звук идёт в нос.',
    tongueX: 0.42,
    tongueY: 0.25,
    lipClose: 1,
  },
  {
    id: 't',
    symbol: 'т',
    place: 'dental',
    voiced: false,
    nasal: false,
    closureTarget: 'alveolar',
    description: 'Глухой переднеязычный взрывной. Кончик языка упирается в верхние резцы.',
    tongueX: 0.96,
    tongueY: 0.92,
    lipClose: 0,
  },
  {
    id: 'd',
    symbol: 'д',
    place: 'dental',
    voiced: true,
    nasal: false,
    closureTarget: 'alveolar',
    description: 'Звонкий переднеязычный взрывной. Смычка у зубов сопровождается голосом.',
    tongueX: 0.96,
    tongueY: 0.92,
    lipClose: 0,
  },
  {
    id: 'n',
    symbol: 'н',
    place: 'dental',
    voiced: true,
    nasal: true,
    closureTarget: 'alveolar',
    description: 'Носовой переднеязычный. Кончик языка перекрывает рот у альвеол, нёбная занавеска открывает путь в нос.',
    tongueX: 0.96,
    tongueY: 0.92,
    lipClose: 0,
  },
  {
    id: 'k',
    symbol: 'к',
    place: 'velar',
    voiced: false,
    nasal: false,
    closureTarget: 'velar',
    description: 'Глухой заднеязычный взрывной. Задняя спинка языка прижимается к мягкому нёбу.',
    tongueX: 0.12,
    tongueY: 0.96,
    lipClose: 0,
  },
  {
    id: 'g',
    symbol: 'г',
    place: 'velar',
    voiced: true,
    nasal: false,
    closureTarget: 'velar',
    description: 'Звонкий заднеязычный взрывной. Смычка задней спинки языка у мягкого нёба с голосом.',
    tongueX: 0.12,
    tongueY: 0.96,
    lipClose: 0,
  },
  {
    id: 'kh',
    symbol: 'х',
    place: 'velar',
    voiced: false,
    nasal: false,
    fricative: true,
    closureTarget: 'velar',
    description: 'Глухой щелевой. Задняя часть языка образует узкую щель у мягкого нёба.',
    tongueX: 0.14,
    tongueY: 0.84,
    lipClose: 0,
  },
];

export const CONSONANT_GROUPS: { place: ConsonantTarget['place']; heading: string }[] = [
  { place: 'labial', heading: 'ГУБНЫЕ · СМЫЧКА ГУБ' },
  { place: 'dental', heading: 'ЗУБНЫЕ · КОНЧИК ЯЗЫКА' },
  { place: 'velar', heading: 'ЗАДНЕЯЗЫЧНЫЕ · МЯГКОЕ НЁБО' },
];

export const SPEAK_SAMPLE_PHRASES = [
  'Привет, как звучит твой голос?',
  'Мама мыла раму',
  'Лёгкое дыхание и звонкий тон',
  'А о у э и ы',
];

export const INITIAL_VOICE_ANATOMY_STATE: VoiceAnatomyState = {
  activeTab: 'modes',
  activePresetId: 'neutral',
  viewMode: 'atlas',
  cameraFocus: 'general',
  layers: {
    larynx: true,
    lungs_diaphragm: true,
    tongue_palate: true,
    lips: true,
    teeth_jaw: true,
    nasal: true,
    cervical_spine: true,
    thoracic_spine: true,
    discs: true,
    skull: true,
    ribcage: false, // toggleable when user wants full bony cage
    neck_muscles: true,
    skin: true,
    airway: true,
    cutaway: true,
  },
  glottis: 'vibrating',
  pitchHz: 220,
  voiceType: 'woman',
  subglotticPressure: 10,
  foldClosure: 58,
  foldThickness: 58,
  breathiness: 0.1,
  vibratoDepth: 26,
  volume: 0.5,
  stroboRate: 'slow',
  soundOn: false,
  larynxHeight: 0,
  twang: 18,
  falseFolds: 18,
  pharynxWidth: 46,
  activeVowelId: 'a',
  vowelF1: 750,
  vowelF2: 1250,
  vowelF3: 2500,
  tongueX: 0.45,
  tongueY: 0.12,
  jawOpen: 0.94,
  lipRound: 0.0,
  velumLowered: 0.05,
  activeConsonantId: null,
  consonantPhase: 0,
};

export function mapFormantsToArticulation(f1: number, f2: number): {
  tongueX: number;
  tongueY: number;
  jawOpen: number;
  lipRound: number;
} {
  const tongueY = Math.max(0.05, Math.min(0.98, 1 - (f1 - 260) / 560));
  const tongueX = Math.max(0.05, Math.min(0.98, (f2 - 640) / 1700));
  const jawOpen = Math.max(0.14, Math.min(0.94, (f1 - 240) / 600));
  const lipRound =
    f2 < 1050 ? Math.min(1, (1050 - f2) / 420) : f2 > 1850 ? -Math.min(0.55, (f2 - 1850) / 600) : 0;
  return { tongueX, tongueY, jawOpen, lipRound };
}

export function mapVoiceTypeScale(voiceType: VoiceType): number {
  if (voiceType === 'woman') return 1.16;
  if (voiceType === 'child') return 1.34;
  return 1.0;
}

const NOTE_NAMES_RU = ['До', 'До♯', 'Ре', 'Ми♭', 'Ми', 'Фа', 'Фа♯', 'Соль', 'Соль♯', 'Ля', 'Си♭', 'Си'];
const NOTE_NAMES_LAT = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];

export function computeDynamicFormants(state: VoiceAnatomyState): ComputedDynamicFormants {
  const scale = mapVoiceTypeScale(state.voiceType);
  const larynxFactor = 1 + (state.larynxHeight / 10) * 0.1;
  const jawFactor = 1 + (state.jawOpen - 0.5) * 0.16;
  const lipF1 = 1 - Math.max(0, state.lipRound) * 0.1 + Math.max(0, -state.lipRound) * 0.06;
  const lipF2 = 1 - state.lipRound * 0.18;
  const lipF3 = 1 - Math.max(0, state.lipRound) * 0.09;
  const pharynxFactor = 1 - ((state.pharynxWidth - 46) / 100) * 0.08;

  const f1 = Math.max(
    200,
    Math.min(1150, Math.round(state.vowelF1 * scale * larynxFactor * jawFactor * lipF1 * pharynxFactor))
  );
  const f2 = Math.max(
    520,
    Math.min(3200, Math.round(state.vowelF2 * scale * larynxFactor * lipF2 * (1 - (state.pharynxWidth - 46) * 0.0005)))
  );

  // Epilaryngeal twang clusters F3 and F4 closer around the 2.6–3.2 kHz singer's formant region
  const twangNorm = state.twang / 100;
  const twangPull = twangNorm * 0.34;
  const baseF3 = state.vowelF3 * scale * larynxFactor * lipF3;
  const f3 = Math.max(1850, Math.min(3850, Math.round(baseF3 * (1 - twangPull) + 2860 * twangPull)));
  const f4 = Math.max(2600, Math.min(4400, Math.round(f3 + 560 - twangNorm * 220)));

  return {
    f1,
    f2,
    f3,
    f4,
    fn: 285,
    twangBoost: twangNorm,
    nasality: state.velumLowered,
  };
}

export function computeAnatomyMetrics(state: VoiceAnatomyState): ComputedAnatomyMetrics {
  const isOpen = state.glottis === 'open';
  const isClosed = state.glottis === 'closed';

  let twangScore = 0;
  if (!isOpen && !isClosed) {
    const rawTwang =
      state.twang * 0.68 +
      (state.foldClosure - 20) * 0.28 +
      Math.max(0, state.larynxHeight) * 0.9 +
      Math.max(0, 60 - state.pharynxWidth) * 0.14 -
      state.breathiness * 24 -
      Math.max(0, state.falseFolds - 52) * 0.35;
    twangScore = Math.round(Math.max(0, Math.min(100, rawTwang)));
  }

  let loadScore = 0;
  if (isOpen) {
    loadScore = 0;
  } else if (isClosed) {
    loadScore = Math.round(
      Math.min(100, Math.max(2, state.falseFolds * 0.35 + Math.abs(state.larynxHeight) * 1.4))
    );
  } else {
    const falseFoldStress =
      state.falseFolds <= 30 ? state.falseFolds * 0.18 : 5.4 + (state.falseFolds - 30) * 0.68;
    const larynxStress =
      Math.max(0, state.larynxHeight) * 2.5 + Math.max(0, -state.larynxHeight) * 1.15;
    const pressureStress = Math.max(0, state.subglotticPressure - 9) * 2.2;
    const closureStress = Math.max(0, state.foldClosure - 64) * 0.85;
    const thicknessPitchConflict =
      state.pitchHz > 290 && state.foldThickness > 62
        ? ((state.pitchHz - 290) / 160) * ((state.foldThickness - 62) / 38) * 26
        : 0;
    loadScore = Math.round(
      Math.max(
        4,
        Math.min(
          100,
          4 + falseFoldStress + larynxStress + pressureStress + closureStress + thicknessPitchConflict
        )
      )
    );
  }

  const loadStatus: ComputedAnatomyMetrics['loadStatus'] =
    loadScore >= 68 ? 'high' : loadScore >= 38 ? 'moderate' : 'safe';

  let mechanismLabel = 'микст';
  if (isOpen) {
    mechanismLabel = 'дыхание';
  } else if (isClosed) {
    mechanismLabel = 'смычка (пауза)';
  } else if (state.pitchHz < 125 && state.foldThickness >= 75) {
    mechanismLabel = 'вокальный фрай';
  } else if (state.foldClosure < 40 && state.foldThickness < 42) {
    mechanismLabel = 'субтон / фальцет';
  } else if (state.pitchHz >= 360 && state.foldThickness < 52) {
    mechanismLabel = 'головной';
  } else if (state.foldThickness >= 68 && state.pitchHz >= 260) {
    mechanismLabel = 'плотный микст / бэлт';
  } else if (state.foldThickness >= 64) {
    mechanismLabel = 'грудной';
  }

  const midi = Math.round(69 + 12 * Math.log2(Math.max(55, state.pitchHz) / 440));
  const oct = Math.floor(midi / 12) - 1;
  const idx = ((midi % 12) + 12) % 12;
  const noteLabel = `${NOTE_NAMES_RU[idx]} ${oct} · ${Math.round(state.pitchHz)} Гц · ${NOTE_NAMES_LAT[idx]}${oct}`;

  return { twangScore, loadScore, loadStatus, mechanismLabel, noteLabel };
}
