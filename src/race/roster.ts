import { PLAYER_STYLE, type CarStyle } from '../vehicle/CarModel';
import type { DriverSkill } from './AIDriver';

/** An AI opponent: a name, a car look, and a driving skill. All names, colours and numbers are original. */
export interface Opponent {
  name: string;
  /** Short colour name for the results screen. */
  colorName: string;
  style: CarStyle;
  skill: Omit<DriverSkill, 'reaction'>;
}

/**
 * The five opponents, from fastest to slowest.
 * They all drive the same car as the player; only their driving skill differs.
 * The car's real cornering limit is about 24 (measured with the race simulator), so even the
 * fastest opponent leaves some speed on the table: a skilled player can beat everyone.
 * Tune `cornerGrip` (m/s² of sideways grip they dare to use) to make the field faster or slower.
 */
export const OPPONENTS: Opponent[] = [
  {
    name: 'Nova',
    colorName: 'Violet',
    style: { paint: 0x6b2fd6, accent: 0xf2f2f2, wing: 'gt', rim: 0x2a2d31, caliper: 0xffffff, finish: 'metallic', number: 1, body: 'exotic' },
    skill: { cornerGrip: 21, braking: 10, lane: 1.2 },
  },
  {
    name: 'Ember',
    colorName: 'Orange',
    style: { paint: 0xff6a00, accent: 0x15171a, wing: 'ducktail', rim: 0x15171a, caliper: 0xe3262f, finish: 'gloss', number: 22, body: 'exotic' },
    skill: { cornerGrip: 20, braking: 9.5, lane: -1.2 },
  },
  {
    name: 'Frost',
    colorName: 'White',
    style: { paint: 0xe9eef3, accent: 0x1f6fd1, wing: 'gt', rim: 0x1f6fd1, caliper: 0x1f6fd1, finish: 'gloss', number: 3, body: 'exotic' },
    skill: { cornerGrip: 19, braking: 9.5, lane: 0.8 },
  },
  {
    name: 'Volt',
    colorName: 'Yellow',
    style: { paint: 0xffc400, accent: 0x15171a, wing: 'none', rim: 0x15171a, caliper: 0x15171a, finish: 'gloss', number: 11, body: 'volt' },
    skill: { cornerGrip: 18, braking: 9, lane: -0.8 },
  },
  {
    name: 'Jade',
    colorName: 'Green',
    style: { paint: 0x0f8a5f, accent: 0xd8b25a, wing: 'ducktail', rim: 0xd8b25a, caliper: 0xd8b25a, finish: 'matte', number: 45, body: 'exotic' },
    skill: { cornerGrip: 16.5, braking: 8.5, lane: 0 },
  },
];

// ------------------------------------------------------------------ The six cars the player can choose from

/** The six cars in the game (the player's original red #7 car and the five opponents' cars). */
export type CarId = 'blaze' | 'nova' | 'ember' | 'frost' | 'volt' | 'jade';

/** One car: its name, colour and look (model, paint, wheels, race number). */
export interface CarEntry {
  id: CarId;
  name: string;
  /** Short colour name, shown on the car-selection screen. */
  colorName: string;
  /** Which model it is, shown on the car-selection screen. */
  modelName: string;
  style: CarStyle;
}

/** The player's original car (red, number 7). Named Blaze so it fits the other cars' names. */
export const PLAYER_CAR: CarEntry = { id: 'blaze', name: 'Blaze', colorName: 'Red', modelName: 'Sports car', style: PLAYER_STYLE };

/** All six cars, in the order shown on the car-selection screen: the player's original car first. */
export const CARS: CarEntry[] = [
  PLAYER_CAR,
  ...OPPONENTS.map((o) => ({
    id: o.name.toLowerCase() as CarId,
    name: o.name,
    colorName: o.colorName,
    modelName: o.style.body === 'volt' ? 'VOLT GT' : 'Sports car',
    style: o.style,
  })),
];

export function carById(id: CarId): CarEntry {
  return CARS.find((c) => c.id === id) ?? PLAYER_CAR;
}

/**
 * The five opponents when the player drives `choice`. With the player's original car, exactly the five
 * opponents above. With an opponent's car, that opponent swaps: it races in the player's original car (red, #7,
 * named Blaze) with its own driving skill, so the race always has the six different cars, each once.
 */
export function opponentsFor(choice: CarEntry): Opponent[] {
  return OPPONENTS.map((o) =>
    o.name.toLowerCase() === choice.id ? { ...o, name: PLAYER_CAR.name, colorName: PLAYER_CAR.colorName, style: PLAYER_CAR.style } : o,
  );
}
