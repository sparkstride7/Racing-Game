import { CARS, carById, type CarId } from '../race/roster';
import { getElement } from './Hud';

export interface CarSelectActions {
  /** A car was picked on the screen (not yet confirmed): show it. */
  preview(id: CarId): void;
  /** The confirmation button (START RACE) was pressed with this car. */
  start(id: CarId): void;
  /** Back to the main menu without changing the car. */
  back(): void;
  /** The player dragged to turn the car round (pixels across and up/down). */
  rotate(dx: number, dy: number): void;
}

const cssColour = (hex: number) => `#${hex.toString(16).padStart(6, '0')}`;

/**
 * The "Choose your car" screen shown after RACE on the main menu: the six cars as cards (colour, name, number),
 * the chosen car's details, and START RACE (or Back). The real 3D car is shown in the middle of the screen and
 * changes as you pick; drag anywhere outside the buttons to turn it round and look at it from every side.
 */
export class CarSelect {
  private readonly panel = getElement('car-select');
  private readonly screen = getElement('start-screen');
  private readonly list = getElement('car-options');
  private readonly options: HTMLButtonElement[];
  private selected: CarId = CARS[0].id;
  private actions: CarSelectActions | null = null;
  private drag: { id: number; x: number; y: number } | null = null;

  constructor() {
    // One card per car, built from the car list so names, colours and numbers always match the cars themselves.
    this.options = CARS.map((car) => {
      const b = document.createElement('button');
      b.className = 'btn car-option';
      b.dataset.car = car.id;
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', 'false');
      b.setAttribute('aria-label', `${car.name}, ${car.colorName}, number ${car.style.number}`);
      b.style.setProperty('--car-colour', cssColour(car.style.paint));
      b.innerHTML = `<span class="car-swatch"></span><span class="car-name"></span><span class="car-number"></span>`;
      (b.querySelector('.car-name') as HTMLElement).textContent = car.name;
      (b.querySelector('.car-number') as HTMLElement).textContent = `#${car.style.number}`;
      b.addEventListener('click', () => this.pick(car.id));
      this.list.appendChild(b);
      return b;
    });
    getElement('car-start').addEventListener('click', () => this.actions?.start(this.selected));
    getElement('car-back').addEventListener('click', () => this.actions?.back());

    // Drag (mouse or finger) on the screen, outside the buttons, to turn the car.
    this.screen.addEventListener('pointerdown', (e) => {
      if (!this.isOpen || this.drag || (e.target as HTMLElement).closest('button')) return;
      this.drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
      this.screen.setPointerCapture?.(e.pointerId);
    });
    this.screen.addEventListener('pointermove', (e) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      this.actions?.rotate(e.clientX - this.drag.x, e.clientY - this.drag.y);
      this.drag.x = e.clientX;
      this.drag.y = e.clientY;
    });
    const endDrag = (e: PointerEvent) => {
      if (this.drag && e.pointerId === this.drag.id) this.drag = null;
    };
    this.screen.addEventListener('pointerup', endDrag);
    this.screen.addEventListener('pointercancel', endDrag);
  }

  get isOpen() {
    return !this.panel.hidden;
  }

  /** The top of the selection panel on screen (pixels), so the car can be shown in the space above it. */
  get panelTop() {
    return this.panel.getBoundingClientRect().top;
  }

  /** Shows the screen with `current` (the player's last choice) already selected. */
  open(current: CarId, actions: CarSelectActions) {
    this.actions = actions;
    this.panel.hidden = false;
    this.pick(current);
  }

  close() {
    this.panel.hidden = true;
    this.actions = null;
    this.drag = null;
  }

  /** Keyboard: ← → (or A / D) previous / next car, Enter starts, Esc goes back. */
  handleKey(e: KeyboardEvent) {
    const step = e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : e.code === 'ArrowRight' || e.code === 'KeyD' ? 1 : 0;
    if (step) {
      e.preventDefault();
      const i = CARS.findIndex((c) => c.id === this.selected);
      this.pick(CARS[(i + step + CARS.length) % CARS.length].id);
    } else if (e.code === 'Enter' || e.code === 'NumpadEnter') {
      e.preventDefault();
      this.actions?.start(this.selected);
    } else if (e.code === 'Escape') {
      e.preventDefault();
      this.actions?.back();
    }
  }

  private pick(id: CarId) {
    this.selected = id;
    const car = carById(id);
    for (const option of this.options) option.setAttribute('aria-checked', String(option.dataset.car === id));
    // The chosen car's details, and the confirmation button in its colour.
    getElement('car-info-name').textContent = car.name;
    getElement('car-info-number').textContent = `#${car.style.number}`;
    getElement('car-info-detail').textContent = `${car.colorName} · ${car.modelName}`;
    this.panel.style.setProperty('--car-colour', cssColour(car.style.paint));
    this.actions?.preview(id);
  }
}
