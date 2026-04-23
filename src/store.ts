/**
 * Global game state management using Zustand
 * Handles all game state including player position, vehicle, settings, and damage tracking
 */

import { create } from 'zustand';
import { CAR_SPAWN_POSITION } from './constants';
import { LOCATIONS, CITY_OFFSET } from './locations';
import {
  defaultSettings,
  normalizeSettings,
  DEFAULT_DRAW_DISTANCE,
  normalizeShadowQuality,
  normalizeWeatherParticleDensity,
  clampPixelRatioCap,
  clampDrawDistance,
  clampTrafficVehicleCount,
  clampBusCount,
  TreeGenerationParams,
  defaultTreeParams,
} from './settings';

/**
 * Re-exported city location data for external use
 * LOCATIONS: Array of [x, y, z] coordinates representing city intersection/block points
 * CITY_OFFSET: [x, z] offset applied to all city generation coordinates
 */
export { LOCATIONS, CITY_OFFSET } from './locations';

/**
 * Clamps traffic vehicle count to valid range [0, 100]
 * @param value - Raw traffic vehicle count input
 * @returns Clamped value within bounds
 */

// ============================================================================
// Type Definitions
// ============================================================================

/** Regions of the car that can receive damage from collisions */
export type CarDamageRegion = 'front' | 'rear' | 'left' | 'right' | 'roof';

/** Damage severity levels based on cumulative damage */
export type CarDamageLevel = 'pristine' | 'scraped' | 'damaged' | 'critical';

/** Current player control mode */
export type PlayerState = 'driving' | 'walking';

/** Available driving camera view modes */
export type DrivingCameraMode = 0 | 1 | 2 | 3;

/** Shadow rendering quality levels */
export type ShadowQuality = 'off' | 'low' | 'high';

/** Weather particle system density settings */
export type WeatherParticleDensity = 'low' | 'medium' | 'high';

/** Maximum possible car damage before destruction */
const MAX_CAR_DAMAGE = 100;

/**
 * Tracks cumulative damage to the player's vehicle
 * @property cumulativeImpulse - Total physics impulse from all collisions
 * @property total - Total damage points (0-100)
 * @property health - Remaining health percentage (100-0)
 * @property level - Current damage severity classification
 * @property lastImpact - Last impact impulse value
 * @property regions - Per-region damage tracking
 */
export interface CarDamageState {
  cumulativeImpulse: number;
  total: number;
  health: number;
  level: CarDamageLevel;
  lastImpact: number;
  regions: Record<CarDamageRegion, number>;
}

/**
 * Tracks game loading progress across multiple initialization stages
 * @property active - Whether loading is currently in progress
 * @property progress - Overall completion percentage (0-100)
 * @property currentStep - Name of the current loading step
 * @property steps - Array of all loading step names
 * @property completedSteps - Number of steps already completed
 */
export interface LoadingState {
  active: boolean;
  progress: number;
  currentStep: string;
  steps: string[];
  completedSteps: number;
}

/**
 * Runtime graphics and gameplay settings
 * All settings have sensible defaults defined in settings.ts
 */
export interface GameSettings {
  shadows: boolean;
  shadowQuality: ShadowQuality;
  postProcessing: boolean;
  cityMap: boolean;
  destructibles: boolean;
  timeOfDay: 'twilight' | 'dusk';
  debugPhysics: boolean;
  devInfo: boolean;
  wireframe: boolean;
  traffic: boolean;
  weather: boolean;
  satelliteView: boolean;
  freeCamera: boolean;
  fov: number;
  drawDistance: number;
  pixelRatioCap: number;
  weatherParticleDensity: WeatherParticleDensity;
  trafficVehicleCount: number;
  busCount: number;
  treeGeneration: TreeGenerationParams;
  regenerateTrees: number;
  worldSeed: number;
  showGrid: boolean;
  showAxes: boolean;
  isMobile: boolean;
}

/**
 * Creates initial damage state for a pristine vehicle
 * @returns Fresh CarDamageState with zero damage
 */
const createInitialCarDamage = (): CarDamageState => ({
  cumulativeImpulse: 0,
  total: 0,
  health: MAX_CAR_DAMAGE,
  level: 'pristine',
  lastImpact: 0,
  regions: {
    front: 0,
    rear: 0,
    left: 0,
    right: 0,
    roof: 0,
  },
});

/**
 * Determines damage level classification based on total damage points
 * @param total - Cumulative damage points (0-100)
 * @returns Corresponding damage level string
 */
const getCarDamageLevel = (total: number): CarDamageLevel => {
  if (total >= 75) return 'critical';
  if (total >= 45) return 'damaged';
  if (total >= 15) return 'scraped';
  return 'pristine';
};

/**
 * Global reference to car position shared across components
 * Updated in real-time by Car component physics, read by camera/UI systems
 * Uses simple object to avoid React re-renders on every position change
 */
export const globalCarPosition = {
  x: CAR_SPAWN_POSITION[0],
  y: CAR_SPAWN_POSITION[1],
  z: CAR_SPAWN_POSITION[2]
};

// ============================================================================
// Game State Interface
// ============================================================================

interface GameState {
  status: 'intro' | 'loading' | 'playing';
  score: number;
  carDamage: CarDamageState;
  loading: LoadingState;
  playerState: PlayerState;
  vehicleType: 'car' | 'van' | 'truck';
  playerPosition: [number, number, number];
  drivingCameraMode: DrivingCameraMode;
  settings: GameSettings;
  startGame: () => Promise<void>;
  registerCarImpact: (impulse: number, region: CarDamageRegion) => void;
  resetCarDamage: () => void;
  updateSetting: (key: keyof GameSettings, value: GameSettings[keyof GameSettings]) => void;
  setPlayerState: (state: PlayerState) => void;
  enterVehicle: () => void;
  exitVehicleTo: (pos: [number, number, number]) => void;
  cycleDrivingCameraMode: () => void;
  setDrivingCameraMode: (mode: number) => void;
  setVehicleType: (type: 'car' | 'van' | 'truck') => void;
  setPlayerPosition: (pos: [number, number, number]) => void;
  interactPrompt: string | null;
  setInteractPrompt: (prompt: string | null) => void;
  settingsUIOpen: boolean;
  toggleSettingsUI: () => void;
  buildMode: 'none' | 'place' | 'erase';
  setBuildMode: (mode: 'none' | 'place' | 'erase') => void;
  brushType: 'tree' | 'rock' | 'building';
  setBrushType: (type: 'tree' | 'rock' | 'building') => void;
  placedObjects: Array<{ id: string; type: 'tree' | 'rock' | 'building'; position: [number, number, number] }>;
  addPlacedObject: (obj: { type: 'tree' | 'rock' | 'building'; position: [number, number, number] }) => void;
  removePlacedObject: (id: string) => void;
}

/**
 * Gets a random city location different from the current one
 * Used for spawning delivery targets (kept for potential future use)
 * @param current - Current [x, y, z] position to avoid
 * @returns New random location from LOCATIONS array
 */
const getRandomLocation = (current: [number, number, number]) => {
  const available = LOCATIONS.filter(l => l[0] !== current[0] || l[2] !== current[2]);
  return available[Math.floor(Math.random() * available.length)];
};

/**
 * Sequential loading stages displayed to user during initialization
 * Each step represents a major game system being initialized
 */
const loadingSteps = [
  'Reserving parking lot spawn',
  'Mounting terrain and road network',
  'Preparing physics and vehicle systems',
  'Streaming city chunks and props',
  'Finalizing gameplay systems',
];

/**
 * Creates initial loading state before game starts
 * @returns LoadingState with zero progress and first step pending
 */
const createInitialLoadingState = (): LoadingState => ({
  active: false,
  progress: 0,
  currentStep: loadingSteps[0],
  steps: loadingSteps,
  completedSteps: 0,
});

/**
 * Waits for the next browser paint frame before resolving
 * Used to ensure loading UI updates between steps
 * @returns Promise that resolves after next frame
 */
const waitForNextPaint = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

/**
 * Waits for a specified number of milliseconds
 * @param ms - Milliseconds to wait
 * @returns Promise that resolves after delay
 */
const wait = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

/**
 * Normalizes driving camera mode input to valid enum values
 * @param mode - Raw numeric camera mode input
 * @returns Valid DrivingCameraMode (0-3)
 */
const clampDrivingCameraMode = (mode: number): DrivingCameraMode => {
  const normalizedMode = Math.trunc(mode);
  if (normalizedMode <= 0) return 0;
  if (normalizedMode === 1) return 1;
  if (normalizedMode === 2) return 2;
  return 3;
};

/**
 * Main Zustand store for game state management
 * Contains all game state and action methods
 */
export const useGameStore = create<GameState>((set, get) => ({
  // ============================================================================
  // Initial State
  // ============================================================================
  status: 'intro',
  score: 0,
  carDamage: createInitialCarDamage(),
  loading: createInitialLoadingState(),
  playerState: 'driving',
  vehicleType: 'car',
  playerPosition: CAR_SPAWN_POSITION,
  drivingCameraMode: 0,
  settings: { ...defaultSettings },

  /**
   * Initiates game startup sequence
   * Transitions from intro -> loading -> playing state
   * Performs sequential loading steps with UI updates
   */
  startGame: async () => {
    if (get().status !== 'intro') {
      return;
    }

    // Reset all state for fresh game start
    set({
      status: 'loading',
      carDamage: createInitialCarDamage(),
      playerState: 'driving',
      playerPosition: CAR_SPAWN_POSITION,
      drivingCameraMode: 0,
      interactPrompt: null,
      loading: createInitialLoadingState(),
    });

    // Initialize global car position reference
    globalCarPosition.x = CAR_SPAWN_POSITION[0];
    globalCarPosition.y = CAR_SPAWN_POSITION[1];
    globalCarPosition.z = CAR_SPAWN_POSITION[2];

    // Execute loading steps sequentially with visual feedback
    for (const [index, step] of loadingSteps.entries()) {
      set(state => ({
        loading: {
          ...state.loading,
          active: true,
          progress: Math.round(((index + 1) / loadingSteps.length) * 100),
          currentStep: step,
          completedSteps: index,
        },
      }));

      // Wait for next paint to show UI update, then delay for effect
      await waitForNextPaint();
      await wait(index === loadingSteps.length - 1 ? 180 : 120);
    }

    // Mark loading complete and enter gameplay
    set(state => ({
      status: 'playing',
      loading: {
        ...state.loading,
        active: false,
        progress: 100,
        currentStep: 'Ready',
        completedSteps: loadingSteps.length,
      },
    }));
  },

  /**
   * Records vehicle collision damage
   * Calculates damage based on collision impulse magnitude
   * Updates both total damage and per-region tracking
   * @param impulse - Physics collision impulse magnitude
   * @param region - Which part of the car was hit
   */
  registerCarImpact: (impulse, region) => {
    if (impulse <= 0) {
      return;
    }

    set(state => {
      // Calculate damage with caps to prevent overflow
      const damageDelta = Math.min(18, impulse * 0.45);
      const total = Math.min(MAX_CAR_DAMAGE, state.carDamage.total + damageDelta);
      const regionDamage = Math.min(MAX_CAR_DAMAGE, state.carDamage.regions[region] + damageDelta);

      return {
        carDamage: {
          cumulativeImpulse: state.carDamage.cumulativeImpulse + impulse,
          total,
          health: Math.max(0, MAX_CAR_DAMAGE - total),
          level: getCarDamageLevel(total),
          lastImpact: impulse,
          regions: {
            ...state.carDamage.regions,
            [region]: regionDamage,
          },
        },
      };
    });
  },

  /** Resets all car damage back to pristine state */
  resetCarDamage: () => set({ carDamage: createInitialCarDamage() }),

  /**
   * Updates a single game setting with normalization
   * Handles special cases where changing one setting affects others
   * @param key - Setting property name to update
   * @param value - New value for the setting
   */
  updateSetting: (key, value) => set(state => {
    // Free camera and satellite view are mutually exclusive
    if (key === 'freeCamera') {
      const enabled = Boolean(value);

      return {
        settings: {
          ...state.settings,
          freeCamera: enabled,
          satelliteView: enabled ? false : state.settings.satelliteView,
        },
      };
    }

    // Satellite view disables free camera
    if (key === 'satelliteView') {
      const enabled = Boolean(value);

      return {
        settings: {
          ...state.settings,
          satelliteView: enabled,
          freeCamera: enabled ? false : state.settings.freeCamera,
        },
      };
    }

    // Shadow quality update also toggles shadows master switch
    if (key === 'shadowQuality') {
      const shadowQuality = normalizeShadowQuality(value);

      return {
        settings: {
          ...state.settings,
          shadowQuality,
          shadows: shadowQuality !== 'off',
        },
      };
    }

    // Turning off shadows sets quality to off
    if (key === 'shadows') {
      const shadows = Boolean(value);

      return {
        settings: {
          ...state.settings,
          shadows,
          shadowQuality: shadows
            ? state.settings.shadowQuality === 'off'
              ? defaultSettings.shadowQuality
              : state.settings.shadowQuality
            : 'off',
        },
      };
    }

    // Pixel ratio has maximum cap for performance
    if (key === 'pixelRatioCap') {
      return {
        settings: {
          ...state.settings,
          pixelRatioCap: clampPixelRatioCap(Number(value)),
        },
      };
    }

    // Weather density has enum normalization
    if (key === 'weatherParticleDensity') {
      return {
        settings: {
          ...state.settings,
          weatherParticleDensity: normalizeWeatherParticleDensity(value),
        },
      };
    }

    // Traffic count is clamped to 0-100 range
    if (key === 'trafficVehicleCount') {
      return {
        settings: {
          ...state.settings,
          trafficVehicleCount: clampTrafficVehicleCount(Number(value)),
        },
      };
    }

    // Bus count is clamped to 0-20 range
    if (key === 'busCount') {
      return {
        settings: {
          ...state.settings,
          busCount: clampBusCount(Number(value)),
        },
      };
    }

    // World seed is clamped
    if (key === 'worldSeed') {
      return {
        settings: {
          ...state.settings,
          worldSeed: Math.max(0, Math.floor(Number(value))),
        },
      };
    }

    // Default: direct property assignment with type safety
    return { settings: { ...state.settings, [key]: value } as GameSettings };
  }),

  /**
   * Switches player between driving and walking modes
   * Only allows state change during active gameplay
   * @param state - Target player state ('driving' or 'walking')
   */
  setPlayerState: (state) => set(store => {
    if (store.status !== 'playing' || store.playerState === state) {
      return {};
    }

    return {
      playerState: state,
      interactPrompt: null,
    };
  }),

  /**
   * Enters vehicle from walking mode
   * Transitions player to driving state
   */
  enterVehicle: () => set(store => {
    if (store.status !== 'playing' || store.playerState !== 'walking') {
      return {};
    }

    return {
      playerState: 'driving',
      interactPrompt: null,
    };
  }),

  /**
   * Exits vehicle to walking mode at specified position
   * Places player at given coordinates outside vehicle
   * @param pos - [x, y, z] world position to spawn player
   */
  exitVehicleTo: (pos) => set(store => {
    if (store.status !== 'playing' || store.playerState !== 'driving') {
      return {};
    }

    return {
      playerState: 'walking',
      playerPosition: pos,
      interactPrompt: null,
    };
  }),

  /**
   * Cycles to next driving camera mode (0-3)
   * Only active when player is driving
   */
  cycleDrivingCameraMode: () => set(store => {
    if (store.status !== 'playing' || store.playerState !== 'driving') {
      return {};
    }

    return {
      drivingCameraMode: ((store.drivingCameraMode + 1) % 4) as DrivingCameraMode,
    };
  }),

  /** Sets specific driving camera mode with validation */
  setDrivingCameraMode: (mode) => set({
    drivingCameraMode: clampDrivingCameraMode(mode),
  }),

  /** Changes the vehicle type (car/van/truck) */
  setVehicleType: (type) => set({ vehicleType: type }),

  /**
   * Updates player world position
   * Only triggers state change if position actually differs
   * @param pos - New [x, y, z] world coordinates
   */
  setPlayerPosition: (pos) => set(state => {
    if (
      state.playerPosition[0] === pos[0] &&
      state.playerPosition[1] === pos[1] &&
      state.playerPosition[2] === pos[2]
    ) {
      return {};
    }

    return { playerPosition: pos };
  }),
  interactPrompt: null,
  setInteractPrompt: (prompt) => set({ interactPrompt: prompt }),
  settingsUIOpen: false,
  toggleSettingsUI: () => set(state => ({ settingsUIOpen: !state.settingsUIOpen })),
  buildMode: 'none',
  setBuildMode: (mode) => set({ buildMode: mode }),
  brushType: 'tree',
  setBrushType: (type) => set({ brushType: type }),
  placedObjects: [],
  addPlacedObject: (obj) => set(state => ({
    placedObjects: [...state.placedObjects, { ...obj, id: `${obj.type}-${Date.now()}-${Math.random().toString(36).slice(2)}` }]
  })),
  removePlacedObject: (id) => set(state => ({
    placedObjects: state.placedObjects.filter(o => o.id !== id)
  })),
}));
export const offsetCityPosition = (x: number, y: number, z: number): [number, number, number] => [
  x + CITY_OFFSET[0],
  y,
  z + CITY_OFFSET[1],
];

export const offsetCityPoint = (x: number, z: number): [number, number] => [
  x + CITY_OFFSET[0],
  z + CITY_OFFSET[1],
];
