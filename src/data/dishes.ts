export interface DishConfig {
  id: string;
  name: string;
  headline: string;
  chapterTitle: string;
  chapterNote: string;
  timeLabel: string;
  clockTime: string;
  hours: number;
  minutes: number;
  bgColor: string;
  bgGradient: string;
  lightTint: string;
  headlineColor: string;
  isDark: boolean;
  price: number;
  description: string;
  tags: string[];
  hasSteam: boolean;
  imagePath: string;
  macroPath: string;
  ingredients: string[];
  sequenceFrames: string[];
  frameCount: number;
}

export const ASSETS = {
  dishes: {
    dimsum: '/src/assets/images/dish_dimsum_1796891391364.jpg',
    paella: '/src/assets/images/dish_paella_1796891391123.jpg',
    tagine: '/src/assets/images/dish_tagine_1796891390944.jpg',
    tacos: '/src/assets/images/dish_tacos_1796891393011.jpg',
    brulee: '/src/assets/images/dish_brulee_1796891391697.jpg',
    souffle: '/src/assets/images/dish_souffle_1796891391972.jpg',
  },
  macros: {
    dimsum: '/src/assets/images/macro_dumpling_1796891845461.jpg',
    paella: '/src/assets/images/macro_paella_1796891843978.jpg',
    tagine: '/src/assets/images/dish_tagine_1796891390944.jpg',
    tacos: '/src/assets/images/dish_tacos_1796891393011.jpg',
    brulee: '/src/assets/images/macro_brulee_1796891844678.jpg',
    souffle: '/src/assets/images/macro_souffle_1796891845505.jpg',
  },
  editorial: {
    chef: '/src/assets/images/chef_hands_kitchen_1796891842036.jpg',
    room: '/src/assets/images/dining_room_night_1796891843283.jpg',
  },
  // Drop external frame sequence URLs here (e.g. /assets/seq/dimsum/0001.webp ...);
  // when empty, ScrubSequence smoothly renders photographic canvas keyframes from dish + macro assets.
  sequences: {
    dimsum: [] as string[],
    paella: [] as string[],
    tagine: [] as string[],
    tacos: [] as string[],
    brulee: [] as string[],
    souffle: [] as string[],
  },
} as const;

export const DISHES: DishConfig[] = [
  {
    id: 'dimsum',
    name: 'Prawn Har Gow',
    headline: 'DIM SUM',
    chapterTitle: 'THE LID LIFTS',
    chapterNote: 'Woven bamboo opens in a burst of ginger steam and pleated crystal skin.',
    timeLabel: 'Mid-morning',
    clockTime: '10:30',
    hours: 10,
    minutes: 30,
    bgColor: '#98B88E',
    bgGradient: 'radial-gradient(circle at 50% 35%, #A9C79E 0%, #98B88E 56%, #7C9D72 100%)',
    lightTint: 'transparent',
    headlineColor: '#B4281C',
    isDark: false,
    price: 14,
    description: 'Crystal prawn har gow, a dozen pleats each, served steaming with charred chili oil.',
    tags: ['Steamed', 'Wild Prawn', 'Morning'],
    hasSteam: true,
    imagePath: ASSETS.dishes.dimsum,
    macroPath: ASSETS.macros.dimsum,
    ingredients: ['chili', 'sesame', 'basil', 'chili', 'sesame', 'petal', 'basil', 'chili'],
    sequenceFrames: ASSETS.sequences.dimsum,
    frameCount: 72,
  },
  {
    id: 'paella',
    name: 'Saffron Sea Paella',
    headline: 'PAELLA',
    chapterTitle: 'RAIN OF SAFFRON',
    chapterNote: 'Crimson threads and sea prawns meet blistered iron and pressed golden citrus.',
    timeLabel: 'Golden hour',
    clockTime: '18:10',
    hours: 18,
    minutes: 10,
    bgColor: '#DF923F',
    bgGradient: 'radial-gradient(circle at 52% 32%, #EBAA5D 0%, #DF923F 56%, #BE7022 100%)',
    lightTint: 'rgba(255, 214, 150, 0.14)',
    headlineColor: '#7C1912',
    isDark: false,
    price: 26,
    description: 'Crisp saffron socarrat blistered over embers with sweet prawns, mussels, and pressed lemon.',
    tags: ['Wood-Fired', 'Shellfish', 'Shareable'],
    hasSteam: true,
    imagePath: ASSETS.dishes.paella,
    macroPath: ASSETS.macros.paella,
    ingredients: ['saffron', 'lime', 'chili', 'saffron', 'basil', 'saffron', 'lime', 'petal'],
    sequenceFrames: ASSETS.sequences.paella,
    frameCount: 72,
  },
  {
    id: 'tagine',
    name: 'Preserved Lemon Tagine',
    headline: 'TAGINE',
    chapterTitle: 'SLOW COOKED',
    chapterNote: 'Conical clay traps hearth smoke until lamb, olive, and brine melt together.',
    timeLabel: 'Supper',
    clockTime: '21:00',
    hours: 21,
    minutes: 0,
    bgColor: '#2B2A6B',
    bgGradient: 'radial-gradient(circle at 48% 30%, #3E3D8A 0%, #2B2A6B 58%, #1A1949 100%)',
    lightTint: 'rgba(230, 184, 92, 0.2)',
    headlineColor: '#E6B85C',
    isDark: true,
    price: 22,
    description: 'Slow-braised lamb shoulder steeped in saffron broth, cracked olives, and Meyer lemon peel.',
    tags: ['Clay-Pot', 'Spiced Lamb', 'Supper'],
    hasSteam: true,
    imagePath: ASSETS.dishes.tagine,
    macroPath: ASSETS.macros.tagine,
    ingredients: ['saffron', 'lime', 'sesame', 'basil', 'saffron', 'chili', 'petal', 'saffron'],
    sequenceFrames: ASSETS.sequences.tagine,
    frameCount: 72,
  },
  {
    id: 'tacos',
    name: 'Heirloom Carne Tacos',
    headline: 'TACOS',
    chapterTitle: 'BUILT IN SECONDS',
    chapterNote: 'Hot masa, seared beef, crisp white onion, and bright lime droplets in flight.',
    timeLabel: 'High noon',
    clockTime: '12:40',
    hours: 12,
    minutes: 40,
    bgColor: '#E4559A',
    bgGradient: 'radial-gradient(circle at 50% 34%, #EE77B1 0%, #E4559A 58%, #BC3777 100%)',
    lightTint: 'rgba(255, 240, 245, 0.28)',
    headlineColor: '#1E219E',
    isDark: false,
    price: 12,
    description: 'Pressed heirloom corn tortillas cradling oak-grilled steak, sharp white onion, and lime.',
    tags: ['Griddle', 'Heirloom Corn', 'Midday'],
    hasSteam: false,
    imagePath: ASSETS.dishes.tacos,
    macroPath: ASSETS.macros.tacos,
    ingredients: ['lime', 'chili', 'basil', 'lime', 'chili', 'petal', 'sesame', 'lime'],
    sequenceFrames: ASSETS.sequences.tacos,
    frameCount: 72,
  },
  {
    id: 'brulee',
    name: 'Torched Crème Brûlée',
    headline: 'BRÛLÉE',
    chapterTitle: 'THE CRACK',
    chapterNote: 'Torch flame glassifies raw cane over cold Madagascar vanilla-bean cream.',
    timeLabel: 'Late supper',
    clockTime: '22:15',
    hours: 22,
    minutes: 15,
    bgColor: '#1D2354',
    bgGradient: 'radial-gradient(circle at 50% 32%, #2B3475 0%, #1D2354 60%, #111538 100%)',
    lightTint: 'rgba(230, 184, 92, 0.16)',
    headlineColor: '#E6B85C',
    isDark: true,
    price: 11,
    description: 'Silky vanilla-bean custard sealed beneath amber burnt sugar with cold garden raspberries.',
    tags: ['Custard', 'Caramelized', 'Sweet'],
    hasSteam: false,
    imagePath: ASSETS.dishes.brulee,
    macroPath: ASSETS.macros.brulee,
    ingredients: ['raspberry', 'basil', 'petal', 'raspberry', 'petal', 'basil', 'raspberry', 'sesame'],
    sequenceFrames: ASSETS.sequences.brulee,
    frameCount: 72,
  },
  {
    id: 'souffle',
    name: 'Warm Cocoa Soufflé',
    headline: 'SOUFFLÉ',
    chapterTitle: 'RISE',
    chapterNote: 'Whipped meringue climbs above fluted porcelain before fine snow sugar settles.',
    timeLabel: 'First light',
    clockTime: '06:30',
    hours: 6,
    minutes: 30,
    bgColor: '#F3C9B8',
    bgGradient: 'radial-gradient(circle at 50% 34%, #FBE0D4 0%, #F3C9B8 58%, #DFA894 100%)',
    lightTint: 'rgba(255, 232, 214, 0.4)',
    headlineColor: '#8F1E16',
    isDark: false,
    price: 13,
    description: 'Feather-light dark chocolate soufflé risen to order, snowed with sugar and wild berries.',
    tags: ['Baked to Order', 'Dark Cocoa', 'Dawn'],
    hasSteam: true,
    imagePath: ASSETS.dishes.souffle,
    macroPath: ASSETS.macros.souffle,
    ingredients: ['raspberry', 'petal', 'raspberry', 'basil', 'petal', 'raspberry', 'sesame', 'petal'],
    sequenceFrames: ASSETS.sequences.souffle,
    frameCount: 72,
  },
];

export interface IngredientExplodedItem {
  id: string;
  name: string;
  origin: string;
  note: string;
  image: string;
  bgTint: string;
  speed: number;
}

export const INGREDIENT_EXPLODED: IngredientExplodedItem[] = [
  {
    id: 'saffron',
    name: 'Autumn Saffron',
    origin: 'SAFFRON · LA MANCHA',
    note: 'Hand-plucked stigmas toasted gently in olive oil before broth hits the iron pan.',
    image: ASSETS.macros.paella,
    bgTint: '#2A1B12',
    speed: 1.0,
  },
  {
    id: 'har-gow',
    name: 'Crystal Starch Wrapper',
    origin: 'WHEAT STARCH · GUANGDONG',
    note: 'Scalded wheat and tapioca dough rolled paper-thin to reveal sweet wild prawn.',
    image: ASSETS.macros.dimsum,
    bgTint: '#1F261D',
    speed: 1.15,
  },
  {
    id: 'caramel',
    name: 'Burnt Cane Glass',
    origin: 'MUSCOVADO · REUNION ISLAND',
    note: 'Coarse raw sugar blistered by open flame until brittle as stained glass.',
    image: ASSETS.macros.brulee,
    bgTint: '#1D1E36',
    speed: 0.92,
  },
  {
    id: 'valrhona',
    name: '70% Roasted Cacao',
    origin: 'GUANAJA · TRINIDAD & VENEZUELA',
    note: 'Single-harvest dark couverture folded into stiff copper-bowl egg whites.',
    image: ASSETS.macros.souffle,
    bgTint: '#2C1B19',
    speed: 1.08,
  },
  {
    id: 'preserved-lemon',
    name: 'Cured Meyer Lemon',
    origin: 'BRINED CITRUS · FEZ',
    note: 'Six weeks in sea salt and bay leaves until the pith turns silky and floral.',
    image: ASSETS.dishes.tagine,
    bgTint: '#22214A',
    speed: 0.95,
  },
  {
    id: 'heirloom-masa',
    name: 'Nixtamalized Corn',
    origin: 'CRIOLLO MAIZE · OAXACA',
    note: 'Volcanic-stone ground masa pressed fresh to order on blazing cast iron.',
    image: ASSETS.dishes.tacos,
    bgTint: '#36182A',
    speed: 1.12,
  },
];
