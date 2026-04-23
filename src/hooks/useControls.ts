/**
 * Keyboard input hook for game controls
 * Provides unified keyboard state to all game components
 * Uses singleton pattern to avoid duplicate event listeners
 */

import { useEffect } from 'react';

/**
 * Control state interface mapping keyboard state to game actions
 * @property forward - W key pressed
 * @property backward - S key pressed
 * @property left - A key pressed
 * @property right - D key pressed
 * @property brake - Space key pressed
 * @property reset - R key pressed
 * @property lights - L key pressed
 * @property sprint - Shift key pressed
 * @property interactPressId - Unique ID for E key press events
 * @property jumpPressId - Unique ID for jump (Space) press events
 * @property lightsToggleId - Unique ID for L key toggle events
 * @property cameraCyclePressId - Unique ID for C key press events
 */
export interface Controls {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  brake: boolean;
  reset: boolean;
  lights: boolean;
  sprint: boolean;
  interactPressId: number;
  jumpPressId: number;
  lightsToggleId: number;
  cameraCyclePressId: number;
}

/**
 * Shared control state singleton
 * Single instance ensures deterministic input across all consumers
 * Initialized once and updated by the first consumer's event listeners
 */
const sharedControls: Controls = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  brake: false,
  reset: false,
  lights: false,
  sprint: false,
  interactPressId: 0,
  jumpPressId: 0,
  lightsToggleId: 0,
  cameraCyclePressId: 0,
};

// Track number of consumers to manage listener lifecycle
let consumerCount = 0;
// Store cleanup function for event listeners
let teardownListeners: (() => void) | null = null;

/**
 * Checks if event target is a text input field
 * Prevents game controls when typing in UI elements
 * @param target - DOM event target
 * @returns true if target is text input
 */
const isTypingTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tagName = target.tagName;
  return tagName === 'INPUT' || tagName === 'SELECT' || tagName === 'TEXTAREA';
};

/**
 * Sets up global keyboard event listeners
 * Only attaches once regardless of how many consumers call useControls()
 * Handles keydown/keyup events and updates shared control state
 */
function attachListeners() {
  if (teardownListeners || typeof window === 'undefined') {
    return;
  }

  /**
   * Clears all transient (hold-type) control states
   * Called when window loses focus or visibility
   */
  const clearTransientControls = () => {
    sharedControls.forward = false;
    sharedControls.backward = false;
    sharedControls.left = false;
    sharedControls.right = false;
    sharedControls.brake = false;
    sharedControls.reset = false;
    sharedControls.sprint = false;
  };

  /**
   * Checks if a key is a gameplay control key
   * Used to determine if default browser behavior should be prevented
   * @param e - Keyboard event to check
   * @returns true if key is a game control
   */
  const isGameplayKey = (e: KeyboardEvent) => {
    const key = e.key.toLowerCase();
    return (
      key === 'w' ||
      key === 'a' ||
      key === 's' ||
      key === 'd' ||
      key === 'arrowup' ||
      key === 'arrowdown' ||
      key === 'arrowleft' ||
      key === 'arrowright' ||
      key === ' ' ||
      key === 'shift' ||
      key === 'r' ||
      key === 'e' ||
      key === 'l' ||
      key === 'c'
    );
  };

  /** Keydown handler - sets control states on press */
  const handleKeyDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) {
      return;
    }

    if (isGameplayKey(e)) {
      e.preventDefault();
    }

    switch (e.key.toLowerCase()) {
      case 'w':
      case 'arrowup':
        sharedControls.forward = true;
        break;
      case 's':
      case 'arrowdown':
        sharedControls.backward = true;
        break;
      case 'a':
      case 'arrowleft':
        sharedControls.left = true;
        break;
      case 'd':
      case 'arrowright':
        sharedControls.right = true;
        break;
      case 'shift':
        sharedControls.sprint = true;
        break;
      case ' ':
        sharedControls.brake = true;
        if (!e.repeat) {
          // Space is level-triggered for car braking but edge-triggered for the
          // player's jump. Keeping both signals in the shared object lets each
          // runtime system consume the same key in the way it needs.
          sharedControls.jumpPressId += 1;
        }
        break;
      case 'r':
        sharedControls.reset = true;
        break;
      case 'e':
        if (!e.repeat) {
          sharedControls.interactPressId += 1;
        }
        break;
      case 'l':
        if (!e.repeat) {
          sharedControls.lights = !sharedControls.lights;
          sharedControls.lightsToggleId += 1;
        }
        break;
      case 'c':
        if (!e.repeat) {
          sharedControls.cameraCyclePressId += 1;
        }
        break;
    }
  };

  /** Keyup handler - clears control states on release */
  const handleKeyUp = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) {
      return;
    }

    if (isGameplayKey(e)) {
      e.preventDefault();
    }

    switch (e.key.toLowerCase()) {
      case 'w':
      case 'arrowup':
        sharedControls.forward = false;
        break;
      case 's':
      case 'arrowdown':
        sharedControls.backward = false;
        break;
      case 'a':
      case 'arrowleft':
        sharedControls.left = false;
        break;
      case 'd':
      case 'arrowright':
        sharedControls.right = false;
        break;
      case 'shift':
        sharedControls.sprint = false;
        break;
      case ' ':
        sharedControls.brake = false;
        break;
      case 'r':
        sharedControls.reset = false;
        break;
      case 'e':
        break;
    }
  };

  /** Window blur handler - clears controls when focus lost */
  const handleBlur = () => {
    clearTransientControls();
  };

  /** Visibility change handler - clears controls when tab hidden */
  const handleVisibilityChange = () => {
    if (document.hidden) {
      clearTransientControls();
    }
  };

  // Register event listeners
  window.addEventListener('keydown', handleKeyDown);
  window.addEventListener('keyup', handleKeyUp);
  window.addEventListener('blur', handleBlur);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  // Store cleanup function
  teardownListeners = () => {
    window.removeEventListener('keydown', handleKeyDown);
    window.removeEventListener('keyup', handleKeyUp);
    window.removeEventListener('blur', handleBlur);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
    clearTransientControls();
    teardownListeners = null;
  };
}

/**
 * React hook providing keyboard control state
 * Singleton pattern ensures single listener set regardless of consumer count
 * @returns Shared Controls object with live keyboard state
 */
export function useControls(): Controls {
  useEffect(() => {
    consumerCount += 1;
    if (consumerCount === 1) {
      attachListeners();
    }

    return () => {
      consumerCount -= 1;
      if (consumerCount === 0) {
        teardownListeners?.();
      }
    };
  }, []);

  // Returning the same object reference on every render keeps consumption cheap
  // inside useFrame while still exposing live-updating fields.
  return sharedControls;
}
