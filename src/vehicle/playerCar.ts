import { CARS, PLAYER_CAR, type CarId } from '../race/roster';

const STORAGE_KEY = 'racing-game-car';

/**
 * The car the player chose last time on this device (one of the six cars in `CARS`).
 * A first-time player, or a browser that blocks storage, gets the original red car (#7).
 */
export function loadCarChoice(): CarId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (CARS.some((c) => c.id === saved)) return saved as CarId;
  } catch {
    /* storage blocked: use the default */
  }
  return PLAYER_CAR.id;
}

/** Remembers the player's car on this device (silently does nothing if the browser blocks it). */
export function saveCarChoice(id: CarId) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* storage blocked: the choice still applies until the game is closed */
  }
}
