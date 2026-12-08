import { CANVAS_H, CANVAS_W } from './constants.js';
import { unprojectScreen } from './effects.js';

export class InputController {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks;
    this.camera = { x: 0, zoom: 1 };
    this.keys = new Set();
    this.mouseDownLeft = false;
    this.leftJustPressed = false;
    this.rightJustPressed = false;
    this.middleJustPressed = false;
    this.eJustPressed = false;
    this.fJustPressed = false;
    this.qJustPressed = false;
    this.tJustPressed = false;
    this.spaceJustPressed = false;
    this.aimWorldX = CANVAS_W * 0.5;
    this.aimWorldY = CANVAS_H * 0.5;
    this.hasPointerAim = false;

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        e.preventDefault();
      }
      if (!this.keys.has(code)) {
        if (code === 'KeyE') this.eJustPressed = true;
        if (code === 'KeyF') this.fJustPressed = true;
        if (code === 'KeyQ') this.qJustPressed = true;
        if (code === 'KeyT') this.tJustPressed = true;
        if (code === 'Space') this.spaceJustPressed = true;
        if (code === 'KeyP' || code === 'Escape') this.callbacks.onPauseToggle?.();
        if (code === 'KeyR') this.callbacks.onRematch?.();
        if (code === 'KeyM') this.callbacks.onMuteToggle?.();
      }
      this.keys.add(code);
      this.callbacks.onInteract?.();
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDownLeft = false;
    });

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const sx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
      const sy = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
      const world = unprojectScreen(sx, sy, this.camera);
      this.aimWorldX = world.x;
      this.aimWorldY = world.y;
      this.hasPointerAim = true;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this.callbacks.onInteract?.();
      if (e.button === 0) {
        this.mouseDownLeft = true;
        this.leftJustPressed = true;
      } else if (e.button === 1) {
        e.preventDefault();
        this.middleJustPressed = true;
      } else if (e.button === 2) {
        this.rightJustPressed = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.mouseDownLeft = false;
      }
    });

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });
  }

  sampleAndConsume() {
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveY -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveY += 1;

    const frame = {
      moveX,
      moveY,
      sprint: this.keys.has('ShiftLeft') || this.keys.has('ShiftRight'),
      shootHeld: this.mouseDownLeft || this.keys.has('Space'),
      shootJustPressed: this.leftJustPressed || this.spaceJustPressed,
      passPressed: this.rightJustPressed || this.eJustPressed,
      lobPressed: this.fJustPressed || this.middleJustPressed,
      switchPressed: this.qJustPressed,
      stancePressed: this.tJustPressed,
      tacklePressed: this.leftJustPressed || this.spaceJustPressed,
      aimWorldX: this.aimWorldX,
      aimWorldY: this.aimWorldY,
      hasPointerAim: this.hasPointerAim,
    };

    this.leftJustPressed = false;
    this.rightJustPressed = false;
    this.middleJustPressed = false;
    this.eJustPressed = false;
    this.fJustPressed = false;
    this.qJustPressed = false;
    this.tJustPressed = false;
    this.spaceJustPressed = false;

    return frame;
  }
}
