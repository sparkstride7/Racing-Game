import * as THREE from 'three';
import { CAMERA, CAR } from '../config';
import { clamp, damp, dampAngle } from '../utils/math';

/**
 * Third-person camera.
 * - "showcase": slowly circles the car (start screen). On the car-selection screen it moves closer ("inspect"):
 *   the player can drag to turn round the car and look at it from above or below, and the car is framed in the
 *   space above the selection panel.
 * - "chase": follows behind the car, swinging round smoothly in corners,
 *   pulling back and widening the view as speed builds.
 */
export class ChaseCamera {
  readonly camera: THREE.PerspectiveCamera;

  private mode: 'showcase' | 'chase' = 'showcase';
  private transition = 1;
  private yaw = 0;
  private height = 0;
  private speedEffect = 0;
  private showcaseAngle = 0.9;
  private initialized = false;
  // Car-selection close-up ("inspect").
  private inspecting = false;
  /** Camera height above the car while inspecting (the player changes it by dragging up and down). */
  private inspectHeight = 1.25;
  /** Seconds since the player last turned the car (it turns slowly by itself again after a pause). */
  private idle = 0;
  /** The orbit's current distance and height, eased towards the menu or the close-up values. */
  private orbitDistance = 7.5;
  private orbitHeight = 1.4;
  /** How far (pixels) the view is shifted so the car sits in the free space above the selection panel. */
  private frameShift = 0;
  private frameShiftTarget = 0;

  private readonly forward = new THREE.Vector3();
  private readonly chasePos = new THREE.Vector3();
  private readonly chaseLook = new THREE.Vector3();
  private readonly showcasePos = new THREE.Vector3();
  private readonly showcaseLook = new THREE.Vector3();
  private readonly lookAt = new THREE.Vector3();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, aspect, CAMERA.near, CAMERA.far);
  }

  /** Switch from the start-screen orbit to following the car. */
  startChase() {
    this.mode = 'chase';
    this.transition = 0;
  }

  /** Back to slowly circling the car (main menu). */
  showcase() {
    this.mode = 'showcase';
    this.initialized = false;
  }

  /** Car-selection screen open (close-up the player can turn) or closed (the normal slow orbit). */
  setInspect(on: boolean) {
    this.inspecting = on;
    this.idle = 0;
    if (on) this.inspectHeight = 1.25;
    else this.frameShiftTarget = 0;
  }

  /** The player dragged across (dx) and up/down (dy), in pixels: turn round the car and look from higher or lower. */
  rotateBy(dx: number, dy: number) {
    if (!this.inspecting) return;
    this.showcaseAngle -= dx * 0.009;
    this.inspectHeight = clamp(this.inspectHeight + dy * 0.006, 0.45, 3.2);
    this.idle = 0;
  }

  /**
   * Frames the car in the space above the selection panel, whose top is `panelTop` pixels down a screen
   * `screenHeight` pixels tall (null: centred as normal).
   */
  frameAbove(panelTop: number | null, screenHeight: number) {
    this.frameShiftTarget = panelTop === null ? 0 : Math.max(0, screenHeight / 2 - panelTop * 0.55);
  }

  setAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  update(target: THREE.Object3D, speed: number, dt: number) {
    const carPos = target.position;
    this.forward.set(0, 0, 1).applyQuaternion(target.quaternion);
    const carYaw = Math.atan2(this.forward.x, this.forward.z);

    if (!this.initialized) {
      this.yaw = carYaw;
      this.height = carPos.y;
      this.initialized = true;
    }

    // Phones held upright show less sideways, so pull back and widen the view.
    const portrait = this.camera.aspect < 1;
    const speedRatio = clamp(Math.abs(speed) / CAR.topSpeed, 0, 1);
    this.speedEffect = damp(this.speedEffect, speedRatio * speedRatio, 3, dt);

    // --- Chase position: behind the car, using a smoothed heading so corners feel fluid. ---
    this.yaw = dampAngle(this.yaw, carYaw, CAMERA.rotationSmoothing, dt);
    this.height = damp(this.height, carPos.y, CAMERA.heightSmoothing, dt);
    const distance = (CAMERA.distance + CAMERA.distanceBoost * this.speedEffect) * (portrait ? 1.25 : 1);
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    this.chasePos.set(
      carPos.x - sin * distance,
      this.height + CAMERA.height * (portrait ? 1.2 : 1),
      carPos.z - cos * distance,
    );
    this.chaseLook.set(
      carPos.x + sin * CAMERA.lookAhead,
      this.height + CAMERA.lookHeight,
      carPos.z + cos * CAMERA.lookAhead,
    );

    // --- Showcase orbit for the start screen (closer, and turned by the player, on the car-selection screen). ---
    this.idle += dt;
    if (!this.inspecting) this.showcaseAngle += dt * 0.22;
    else if (this.idle > 3) this.showcaseAngle += dt * 0.12; // turns slowly by itself until the player drags
    this.orbitDistance = damp(this.orbitDistance, this.inspecting ? (portrait ? 7.6 : 5.4) : 7.5, 4, dt);
    this.orbitHeight = damp(this.orbitHeight, this.inspecting ? this.inspectHeight : 1.4, 6, dt);
    this.showcasePos.set(
      carPos.x + Math.sin(carYaw + this.showcaseAngle) * this.orbitDistance,
      carPos.y + this.orbitHeight,
      carPos.z + Math.cos(carYaw + this.showcaseAngle) * this.orbitDistance,
    );
    this.showcaseLook.set(carPos.x, carPos.y + 0.2, carPos.z);

    // --- Blend between the two (only during the start transition). ---
    if (this.mode === 'chase') this.transition = Math.min(1, this.transition + dt / 1.4);
    const t = this.mode === 'chase' ? easeInOut(this.transition) : 0;
    this.camera.position.lerpVectors(this.showcasePos, this.chasePos, t);
    this.lookAt.lerpVectors(this.showcaseLook, this.chaseLook, t);
    this.camera.position.y = Math.max(this.camera.position.y, 0.4); // never go under the ground
    this.camera.lookAt(this.lookAt);

    const fov = (CAMERA.fov + CAMERA.fovBoost * this.speedEffect * t) * (portrait ? 1.35 : 1);
    if (Math.abs(fov - this.camera.fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    // Car-selection framing: shift the picture up (without tilting the camera) so the car sits above the panel.
    this.frameShift = damp(this.frameShift, this.frameShiftTarget, 6, dt);
    if (this.frameShift > 0.5) {
      const h = 1000, w = h * this.camera.aspect; // view offset in units of a notional 1000-pixel-high screen
      this.camera.setViewOffset(w, h, 0, (this.frameShift / Math.max(1, window.innerHeight)) * h, w, h);
    } else if (this.camera.view) this.camera.clearViewOffset();
  }
}

const easeInOut = (t: number) => t * t * (3 - 2 * t);
