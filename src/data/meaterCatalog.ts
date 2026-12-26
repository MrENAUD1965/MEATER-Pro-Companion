export type TempUnit = 'F' | 'C';

export type ProteinCategory = 'Beef' | 'Poultry' | 'Pork' | 'Fish' | 'Lamb';

export interface DonenessOption {
  label: string;
  targetF: number;
  carryoverF: number;
  usdaNote?: string;
}

export interface CutPreset {
  id: string;
  protein: ProteinCategory;
  name: string;
  subtitle: string;
  defaultMethod: string;
  defaultAmbientF: number;
  defaultRestMinutes: number;
  estimatedTotalMinutes: number;
  thicknessInches: number;
  imageUrl?: string;
  donenessOptions: DonenessOption[];
  placementTip: string;
}

export interface CookingMethodSpec {
  id: string;
  name: string;
  typicalAmbientF: number;
  ambientMinF: number;
  ambientMaxF: number;
  description: string;
}

export const HERO_PROBE_IMAGE = '/src/assets/images/meater_pro_probe_hero_1798220324965.jpg';

export const COOKING_METHODS: CookingMethodSpec[] = [
  {
    id: 'grill',
    name: 'Charcoal / Gas Grill',
    typicalAmbientF: 450,
    ambientMinF: 325,
    ambientMaxF: 650,
    description: 'High radiant heat with Flame Guard™ protection for direct searing.',
  },
  {
    id: 'smoker',
    name: 'Pellet / Offset Smoker',
    typicalAmbientF: 250,
    ambientMinF: 215,
    ambientMaxF: 285,
    description: 'Low-and-slow convective smoke for collagen breakdown and bark.',
  },
  {
    id: 'cast-iron',
    name: 'Cast Iron Sear',
    typicalAmbientF: 525,
    ambientMinF: 400,
    ambientMaxF: 750,
    description: 'High-heat skillet crust development followed by butter basting.',
  },
  {
    id: 'oven',
    name: 'Convection Oven',
    typicalAmbientF: 375,
    ambientMinF: 300,
    ambientMaxF: 475,
    description: 'Even surrounding air circulation ideal for roasts and whole poultry.',
  },
  {
    id: 'air-fryer',
    name: 'Air Fryer',
    typicalAmbientF: 390,
    ambientMinF: 320,
    ambientMaxF: 430,
    description: 'Rapid convection airflow; 5mm slim probe fits compact fillets cleanly.',
  },
  {
    id: 'sous-vide',
    name: 'Sous Vide Bath',
    typicalAmbientF: 135,
    ambientMinF: 120,
    ambientMaxF: 185,
    description: '100% waterproof submerged precision water bath monitoring.',
  },
  {
    id: 'deep-fryer',
    name: 'Deep Fryer',
    typicalAmbientF: 350,
    ambientMinF: 325,
    ambientMaxF: 385,
    description: 'Waterproof stainless seal rated for oil immersion cooking.',
  },
  {
    id: 'rotisserie',
    name: 'Rotisserie',
    typicalAmbientF: 385,
    ambientMinF: 325,
    ambientMaxF: 450,
    description: '100% wire-free rotation with Bluetooth 5.2 Coded PHY long range.',
  },
];

export const CUT_PRESETS: CutPreset[] = [
  {
    id: 'bone-in-ribeye',
    protein: 'Beef',
    name: 'Bone-In Ribeye',
    subtitle: 'Thick-cut marbled steak · Reverse sear or direct grill',
    defaultMethod: 'Charcoal / Gas Grill',
    defaultAmbientF: 450,
    defaultRestMinutes: 8,
    estimatedTotalMinutes: 26,
    thicknessInches: 1.75,
    imageUrl: '/src/assets/images/cut_ribeye_steak_1798220325287.jpg',
    placementTip: 'Insert horizontally from the side edge past the safety notch, avoiding the rib bone by at least 0.5 in.',
    donenessOptions: [
      { label: 'Rare', targetF: 125, carryoverF: 6 },
      { label: 'Medium Rare', targetF: 135, carryoverF: 6 },
      { label: 'Medium', targetF: 145, carryoverF: 5 },
      { label: 'Medium Well', targetF: 155, carryoverF: 4 },
    ],
  },
  {
    id: 'beef-brisket',
    protein: 'Beef',
    name: 'Whole Packer Brisket',
    subtitle: 'Low-and-slow smoked flat & point · Collagen render',
    defaultMethod: 'Pellet / Offset Smoker',
    defaultAmbientF: 250,
    defaultRestMinutes: 45,
    estimatedTotalMinutes: 540,
    thicknessInches: 4.5,
    imageUrl: '/src/assets/images/cut_brisket_smoke_1798220325704.jpg',
    placementTip: 'Insert diagonally into the thickest center of the flat, keeping the ceramic ambient cap clear of grate grates.',
    donenessOptions: [
      { label: 'Wrap Stage', targetF: 165, carryoverF: 2 },
      { label: 'Sliceable Tender', targetF: 201, carryoverF: 3 },
      { label: 'Competition Pull', targetF: 205, carryoverF: 3 },
    ],
  },
  {
    id: 'whole-chicken',
    protein: 'Poultry',
    name: 'Herb Roasted Chicken',
    subtitle: 'Whole bird · Crisp golden skin & juicy breast',
    defaultMethod: 'Convection Oven',
    defaultAmbientF: 400,
    defaultRestMinutes: 15,
    estimatedTotalMinutes: 68,
    thicknessInches: 3.5,
    imageUrl: '/src/assets/images/cut_poultry_roast_1798220326306.jpg',
    placementTip: 'Insert diagonally into the thickest part of the breast toward the center, clear of the wishbone and cavity.',
    donenessOptions: [
      { label: 'Chef Juicy Breast', targetF: 157, carryoverF: 8, usdaNote: 'Holds 165°F thermal safety during rest' },
      { label: 'USDA Standard', targetF: 165, carryoverF: 5, usdaNote: 'USDA recommended poultry safe temp' },
    ],
  },
  {
    id: 'king-salmon',
    protein: 'Fish',
    name: 'Wild King Salmon',
    subtitle: 'Skin-on center fillet · Silky translucent flake',
    defaultMethod: 'Cast Iron Sear',
    defaultAmbientF: 410,
    defaultRestMinutes: 4,
    estimatedTotalMinutes: 14,
    thicknessInches: 1.25,
    imageUrl: '/src/assets/images/cut_salmon_fillet_1798220326311.jpg',
    placementTip: 'The 5mm MEATER Pro shaft slides horizontally into the side of delicate fillets without splitting flakes.',
    donenessOptions: [
      { label: 'Mi-Cuit', targetF: 118, carryoverF: 4 },
      { label: 'Medium Rare', targetF: 125, carryoverF: 4 },
      { label: 'USDA Flaky', targetF: 145, carryoverF: 3, usdaNote: 'USDA minimum fish temp' },
    ],
  },
  {
    id: 'pork-shoulder',
    protein: 'Pork',
    name: 'Boston Butt Pulled Pork',
    subtitle: 'Bone-in shoulder · Extended stall & shred texture',
    defaultMethod: 'Pellet / Offset Smoker',
    defaultAmbientF: 250,
    defaultRestMinutes: 35,
    estimatedTotalMinutes: 480,
    thicknessInches: 5.0,
    placementTip: 'Insert into the center mass away from the blade bone; all 5 internal sensors map the coldest pocket.',
    donenessOptions: [
      { label: 'Sliceable', targetF: 185, carryoverF: 4 },
      { label: 'Shredding Tender', targetF: 203, carryoverF: 3 },
    ],
  },
  {
    id: 'rack-of-lamb',
    protein: 'Lamb',
    name: 'Frenched Rack of Lamb',
    subtitle: 'Herb-crusted crown · Precision pink center',
    defaultMethod: 'Convection Oven',
    defaultAmbientF: 425,
    defaultRestMinutes: 8,
    estimatedTotalMinutes: 24,
    thicknessInches: 1.5,
    placementTip: 'Insert lengthwise along the eye of the loin parallel to the ribs so the tip rests in the center chop.',
    donenessOptions: [
      { label: 'Rare', targetF: 125, carryoverF: 6 },
      { label: 'Medium Rare', targetF: 135, carryoverF: 6 },
      { label: 'Medium', targetF: 145, carryoverF: 5, usdaNote: 'USDA minimum lamb temp' },
    ],
  },
  {
    id: 'pork-chop',
    protein: 'Pork',
    name: 'Double-Cut Pork Chop',
    subtitle: 'Brined center-cut loin · Pan roast & baste',
    defaultMethod: 'Cast Iron Sear',
    defaultAmbientF: 430,
    defaultRestMinutes: 6,
    estimatedTotalMinutes: 19,
    thicknessInches: 1.5,
    placementTip: 'Enter from the fat cap edge horizontally so the stainless shaft sits parallel to the cutting board.',
    donenessOptions: [
      { label: 'Medium (USDA)', targetF: 145, carryoverF: 5, usdaNote: 'USDA safe pork chop with 3-min rest' },
      { label: 'Medium Well', targetF: 155, carryoverF: 4 },
    ],
  },
];

export const MEATER_PRO_SPECS = [
  { label: 'Probe Diameter', value: '5.0 mm', detail: '30% thinner than original MEATER for delicate cuts' },
  { label: 'Probe Length', value: '5.12 in (130 mm)', detail: 'Food-grade 304 stainless steel shaft' },
  { label: 'Internal Sensors', value: '5 Multisensors', detail: 'MEATER Smart Temp™ locates true lowest core temp' },
  { label: 'Internal Accuracy', value: '±0.5 °F (±0.3 °C)', detail: 'Calibrated across full 32°F–221°F range' },
  { label: 'Max Internal Temp', value: '221 °F (105 °C)', detail: 'Thermal core protection threshold' },
  { label: 'Max Ambient Temp', value: '1000 °F (550 °C)', detail: 'Flame Guard™ zirconia ceramic open-flame safe' },
  { label: 'Wireless Radio', value: 'Bluetooth 5.2 Coded PHY', detail: 'Long range up to 250 ft (75 m) open air' },
  { label: 'Waterproofing', value: 'Dishwasher Safe', detail: 'Submersible for sous vide & deep frying' },
];

export const FAST_CHARGE_TIERS = [
  { chargeMinutes: 5, cookHours: 2, label: '5 min quick top-up', detail: '2 hours cook time — ideal for steaks & chops' },
  { chargeMinutes: 15, cookHours: 12, label: '15 min standard charge', detail: '12 hours cook time — full brisket or pork shoulder' },
  { chargeMinutes: 30, cookHours: 24, label: '30 min full charge', detail: '24+ hours continuous runtime from 1× AAA dock' },
];

export function formatTemp(tempF: number, unit: TempUnit, decimals = 0): string {
  const val = unit === 'F' ? tempF : ((tempF - 32) * 5) / 9;
  return `${val.toFixed(decimals)}°${unit}`;
}

export function convertTempValue(tempF: number, unit: TempUnit): number {
  return unit === 'F' ? tempF : ((tempF - 32) * 5) / 9;
}

export function toFahrenheit(value: number, fromUnit: TempUnit): number {
  return fromUnit === 'F' ? value : (value * 9) / 5 + 32;
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
