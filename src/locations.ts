/**
 * City location generation
 * Generates intersection and block center coordinates for the procedural city
 */

/**
 * Pre-populated array of city location points
 * Used for delivery spawning and GPS waypoints
 * Populated at module load time
 */
export const LOCATIONS: [number, number, number][] = [];

/**
 * Offset applied to all generated city coordinates
 * Shifts the procedural city to world position [x, z]
 */
export const CITY_OFFSET: [number, number] = [-320, -160];

/**
 * Applies CITY_OFFSET to a raw coordinate
 * @param x - Raw world X coordinate
 * @param y - Raw world Y coordinate (usually 0)
 * @param z - Raw world Z coordinate
 * @returns Offset [x, y, z] tuple
 */
const offsetCityPositionInternal = (x: number, y: number, z: number): [number, number, number] => [
  x + CITY_OFFSET[0],
  y,
  z + CITY_OFFSET[1],
];

// Generate intersection points (road crossings)
const intersections = [-120, -40, 40, 120];
for (const x of intersections) {
  for (const z of intersections) {
    LOCATIONS.push(offsetCityPositionInternal(x, 0, z));
  }
}

// Generate block center points (street midpoints)
const blockCenters = [-160, -80, 0, 80, 160];
for (const x of blockCenters) {
  for (const z of intersections) {
    LOCATIONS.push(offsetCityPositionInternal(x, 0, z));
  }
}
for (const x of intersections) {
  for (const z of blockCenters) {
    LOCATIONS.push(offsetCityPositionInternal(x, 0, z));
  }
}