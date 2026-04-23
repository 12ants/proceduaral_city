/**
 * Game settings management
 * Defines default values and normalization functions for runtime configuration
 */

import type { ShadowQuality, WeatherParticleDensity, GameSettings } from './store';

export interface TreeGenerationParams {
  trunkHeight: number;
  trunkThickness: number;
  branchCount: number;
  branchLengthMin: number;
  branchLengthMax: number;
  branchThickness: number;
  branchAngle: number;
  randomness: number;
  seed: number;
}

export const defaultTreeParams: TreeGenerationParams = {
  trunkHeight: 12,
  trunkThickness: 0.4,
  branchCount: 8,
  branchLengthMin: 4,
  branchLengthMax: 10,
  branchThickness: 0.15,
  branchAngle: 45,
  randomness: 0.5,
  seed: 12345,
};

/**
 * Default draw distance in meters
 * Limits how far objects are rendered
 */
export const DEFAULT_DRAW_DISTANCE = 420;

/**
 * Default device pixel ratio cap
 * Limits rendering resolution for performance (0.75x = 75% of native)
 */
export const DEFAULT_PIXEL_RATIO_CAP = 0.75;
export const DEFAULT_FOV = 50;

/**
 * Default number of AI traffic vehicles
 * Zero means traffic is disabled by default
 */
export const DEFAULT_TRAFFIC_VEHICLE_COUNT = 0;
export const DEFAULT_BUS_COUNT = 0;

/**
 * Default runtime settings applied on game initialization
 * These can be modified in real-time via the Settings UI
 */
export const defaultSettings: GameSettings = {
  shadows: true,
  shadowQuality: 'high',
  postProcessing: false,
  cityMap: true,
  destructibles: false,
  timeOfDay: 'twilight',
  debugPhysics: true,
  devInfo: true,
  wireframe: false,
  traffic: false,
  weather: false,
  satelliteView: false,
  freeCamera: false,
  fov: 50,
  drawDistance: DEFAULT_DRAW_DISTANCE,
  pixelRatioCap: DEFAULT_PIXEL_RATIO_CAP,
  weatherParticleDensity: 'low' as WeatherParticleDensity,
  trafficVehicleCount: DEFAULT_TRAFFIC_VEHICLE_COUNT,
  busCount: DEFAULT_BUS_COUNT,
  treeGeneration: defaultTreeParams,
  regenerateTrees: 0,
  worldSeed: 12345,
  showGrid: true,
  showAxes: false,
  isMobile: false,
};

/**
 * Clamps draw distance to valid range [120, 300] in 10m increments
 * Invalid inputs return default value
 * @param value - Raw draw distance input
 * @returns Normalized draw distance within bounds
 */
export const clampDrawDistance = (value: number) => {
  if (!Number.isFinite(value)) {
    return DEFAULT_DRAW_DISTANCE;
  }

  return Math.min(300, Math.max(120, Math.round(value / 10) * 10));
};

/**
 * Clamps pixel ratio cap to valid range [0.75, 2.0]
 * Invalid inputs return default value
 * @param value - Raw pixel ratio input
 * @returns Normalized pixel ratio within bounds
 */
export const clampPixelRatioCap = (value: number) => {
  if (!Number.isFinite(value)) {
    return DEFAULT_PIXEL_RATIO_CAP;
  }

  return Math.min(2, Math.max(0.75, Math.round(value * 100) / 100));
};

export const clampFov = (value: number) => {
  if (!Number.isFinite(value)) {
    return DEFAULT_FOV;
  }

  return Math.min(80, Math.max(35, Math.round(value)));
};

/**
 * Internal clamp for traffic vehicle count [0, 100]
 * @param value - Raw traffic count input
 * @returns Normalized count within bounds
 */
export const clampTrafficVehicleCount = (value: number) => {
  if (!Number.isFinite(value)) {
    return DEFAULT_TRAFFIC_VEHICLE_COUNT;
  }

  return Math.min(100, Math.max(0, Math.round(value)));
};

export const clampBusCount = (value: number) => {
  if (!Number.isFinite(value)) {
    return DEFAULT_BUS_COUNT;
  }

  return Math.min(20, Math.max(0, Math.round(value)));
};

/**
 * Normalizes weather particle density to valid enum
 * Invalid inputs fall back to default
 * @param value - Raw weather density input
 * @returns Valid WeatherParticleDensity value
 */
export const normalizeWeatherParticleDensity = (value: unknown): WeatherParticleDensity => {
  if (value === 'low' || value === 'medium' || value === 'high') {
    return value;
  }

  return defaultSettings.weatherParticleDensity;
};

/**
 * Normalizes shadow quality to valid enum
 * Invalid inputs fall back to default
 * @param value - Raw shadow quality input
 * @returns Valid ShadowQuality value
 */
export const normalizeShadowQuality = (value: unknown): ShadowQuality => {
  if (value === 'off' || value === 'low' || value === 'high') {
    return value;
  }

  return defaultSettings.shadowQuality;
};

/**
 * Normalizes partial settings object to ensure all required fields
 * Applies clamping to numeric values and enum validation
 * @param settings - Partial settings from external source
 * @returns Complete normalized GameSettings
 */
export const normalizeSettings = (settings: Partial<GameSettings> | undefined): GameSettings => {
  const nextSettings: GameSettings = {
    ...defaultSettings,
    ...settings,
  };

  // Validate shadow quality enum
  nextSettings.shadowQuality = normalizeShadowQuality(settings?.shadowQuality);

  // Sync shadows boolean with shadow quality
  nextSettings.shadows = settings?.shadows ?? nextSettings.shadowQuality !== 'off';

  // Ensure shadows/quality are synchronized
  if (nextSettings.shadowQuality === 'off') {
    nextSettings.shadows = false;
  } else if (!nextSettings.shadows) {
    nextSettings.shadowQuality = 'off';
  } else {
    nextSettings.shadows = true;
  }

  // Clamp numeric values
  nextSettings.drawDistance = clampDrawDistance(nextSettings.drawDistance);
  nextSettings.pixelRatioCap = clampPixelRatioCap(nextSettings.pixelRatioCap);
  nextSettings.fov = clampFov(nextSettings.fov);
  nextSettings.weatherParticleDensity = normalizeWeatherParticleDensity(nextSettings.weatherParticleDensity);
  nextSettings.trafficVehicleCount = clampTrafficVehicleCount(nextSettings.trafficVehicleCount);
  nextSettings.busCount = clampBusCount(nextSettings.busCount);
  nextSettings.treeGeneration = settings?.treeGeneration ? normalizeTreeParams(settings.treeGeneration) : defaultTreeParams;
  nextSettings.regenerateTrees = Math.max(0, Math.floor(nextSettings.regenerateTrees || 0));
  nextSettings.worldSeed = Math.max(0, Math.floor(nextSettings.worldSeed || 12345));

  return nextSettings;
};

function normalizeTreeParams(params: Partial<TreeGenerationParams>): TreeGenerationParams {
  return {
    trunkHeight: Math.max(1, Math.min(30, Number(params.trunkHeight) || defaultTreeParams.trunkHeight)),
    trunkThickness: Math.max(0.1, Math.min(2, Number(params.trunkThickness) || defaultTreeParams.trunkThickness)),
    branchCount: Math.max(0, Math.min(20, Math.floor(Number(params.branchCount) || defaultTreeParams.branchCount))),
    branchLengthMin: Math.max(1, Math.min(20, Number(params.branchLengthMin) || defaultTreeParams.branchLengthMin)),
    branchLengthMax: Math.max(1, Math.min(30, Number(params.branchLengthMax) || defaultTreeParams.branchLengthMax)),
    branchThickness: Math.max(0.05, Math.min(0.5, Number(params.branchThickness) || defaultTreeParams.branchThickness)),
    branchAngle: Math.max(10, Math.min(80, Number(params.branchAngle) || defaultTreeParams.branchAngle)),
    randomness: Math.max(0, Math.min(1, Number(params.randomness) || defaultTreeParams.randomness)),
    seed: Math.max(0, Math.floor(Number(params.seed) || defaultTreeParams.seed)),
  };
}
