import type { InteriorId, PropertyType } from './types';

export const CUSTOM_PLOT_POS = { x: 330, z: -30 };
export const CUSTOM_PLOT_DOOR_POS = { x: 330, z: -9 };

export interface PropertySpec {
  id: Exclude<PropertyType, 'empty'>;
  name: string;
  tagline: string;
  interiorId: InteriorId;
  accent: string;
  lotSize: string;
  storeys: string;
  highlights: string[];
  description: string;
  badge: string;
}

export const PROPERTY_CATALOG: PropertySpec[] = [
  {
    id: 'double_storey',
    name: 'Double Storey Luxury House',
    tagline: 'Modern Villa · Gate & 2nd-Floor Balcony',
    interiorId: 'property_double_storey',
    accent: '#f59e0b',
    lotSize: '40m × 38m',
    storeys: '2 Storeys',
    badge: 'Terrace Villa',
    highlights: [
      'Motorized black-gold sliding gate',
      'Covered 2-car travertine porch',
      'Walk-out 2nd-floor timber balcony',
      'Furnished lounge, dining & bedroom suite',
    ],
    description:
      'A sleek contemporary Malaysian double-storey residence with warm limestone walls, overhanging LED eaves, a wide sliding front gate, and a floating oak staircase leading up to an open-air glass balcony.',
  },
  {
    id: 'bungalow',
    name: 'Grand Bungalow Estate',
    tagline: 'Wider Compound · Huge Arched Gate',
    interiorId: 'property_bungalow',
    accent: '#d4af37',
    lotSize: '48m × 46m',
    storeys: '2-Storey Estate',
    badge: 'Flagship Estate',
    highlights: [
      'Huge monumental arched estate gate',
      'Security guardhouse & water fountain',
      'Extra-wide lawn, gazebo & koi pond',
      'Grand foyer, piano lounge & home cinema',
    ],
    description:
      'An expansive private bungalow compound featuring towering stone gate pillars, a sweeping semicircular motor court, twin-columned portico, garden pavilion, banquet hall, and private cinema wing.',
  },
  {
    id: 'condo_pool',
    name: 'Luxury Condominium',
    tagline: 'Sky Tower · Private Swimming Pool',
    interiorId: 'property_condo_pool',
    accent: '#06b6d4',
    lotSize: '44m × 42m',
    storeys: '18-Storey Tower',
    badge: 'Resort Living',
    highlights: [
      'Private turquoise infinity swimming pool',
      'Teak sun deck, loungers & umbrellas',
      '18-storey glass facade with sky gardens',
      'Penthouse suite overlooking the pool',
    ],
    description:
      'A resort-style Kuala Lumpur luxury condominium crowned by a soaring glass tower and a glowing turquoise infinity pool podium. Step inside the penthouse to walk straight onto the private sky pool terrace.',
  },
  {
    id: 'park_tower',
    name: 'Tower w/ Multi-Storey Car Park',
    tagline: '24-Storey Glass Tower · 5-Level Podium',
    interiorId: 'property_park_tower',
    accent: '#3b82f6',
    lotSize: '44m × 38m',
    storeys: '24 Floors + P5',
    badge: 'Mixed-Use Tower',
    highlights: [
      '5-level open-air multi-storey car park',
      'Internal drive ramps & parked vehicles',
      'Boom-gate entry & glowing P signage',
      'Walk-in parking deck & executive lobby',
    ],
    description:
      'A landmark corporate-residential glass tower perched atop a five-level open multi-storey car park podium with visible concrete ramps, fluorescent decks, painted yellow bays, and a marble lift lobby.',
  },
];

export interface PropertyPlotDef {
  id: number;
  name: string;
  district: string;
  x: number;
  z: number;
  doorX: number;
  doorZ: number;
  price: number;
  defaultOwned: boolean;
  halfW: number;
  halfD: number;
  /** Local Z of front perimeter fence wall / gate */
  gateZ: number;
  /** Half-width of drive-in gate opening */
  gateHalfW: number;
}

export const PROPERTY_PLOTS: PropertyPlotDef[] = [
  {
    id: 0,
    name: 'Lot 1 · Ampang Hilir Estate',
    district: 'Starter Custom Land',
    x: 330,
    z: -30,
    doorX: 330,
    doorZ: -9,
    price: 0,
    defaultOwned: true,
    halfW: 20,
    halfD: 18.5,
    gateZ: 17.6,
    gateHalfW: 4.8,
  },
  {
    id: 1,
    name: 'Lot 2 · Ampang North Ridge',
    district: 'Buyable Residential Land',
    x: 390,
    z: -90,
    doorX: 390,
    doorZ: -69,
    price: 350000,
    defaultOwned: false,
    halfW: 20,
    halfD: 18.5,
    gateZ: 17.6,
    gateHalfW: 4.8,
  },
  {
    id: 2,
    name: 'Lot 3 · Padang Park View',
    district: 'Buyable Corner Land',
    x: 390,
    z: 30,
    doorX: 390,
    doorZ: 51,
    price: 500000,
    defaultOwned: false,
    halfW: 20,
    halfD: 18.5,
    gateZ: 17.6,
    gateHalfW: 4.8,
  },
  {
    id: 3,
    name: 'Lot 4 · Ulu Kelang Crest',
    district: 'Buyable Flagship Estate',
    x: 450,
    z: -30,
    doorX: 450,
    doorZ: -9,
    price: 750000,
    defaultOwned: false,
    halfW: 20,
    halfD: 18.5,
    gateZ: 17.6,
    gateHalfW: 4.8,
  },
];

export function getPropertySpec(type: PropertyType): PropertySpec | null {
  if (type === 'empty') return null;
  return PROPERTY_CATALOG.find((p) => p.id === type) ?? null;
}

export function getPropertyByInteriorId(id: InteriorId): PropertySpec | null {
  return PROPERTY_CATALOG.find((p) => p.interiorId === id) ?? null;
}

export function getPlotDef(plotId: number): PropertyPlotDef {
  return PROPERTY_PLOTS[Math.max(0, Math.min(PROPERTY_PLOTS.length - 1, plotId))];
}
