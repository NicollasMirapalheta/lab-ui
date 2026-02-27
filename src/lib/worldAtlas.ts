import type { Topology, GeometryCollection } from "topojson-specification";

/**
 * Type definition for the world atlas data structure.
 */
export type WorldAtlas = Topology<{
  countries: GeometryCollection;
  land: GeometryCollection;
}>;

/**
 * Singleton cache for the world atlas data.
 * 
 * This prevents multiple `InteractiveGlobe` instances on the same page
 * from loading and parsing the atlas independently, improving TTI (Time to Interactive)
 * for subsequent instances.
 */
let cachedAtlas: WorldAtlas | null = null;
let loadingPromise: Promise<WorldAtlas> | null = null;

/**
 * Fetches and caches the world atlas data.
 * 
 * When called multiple times, returns the same promise until loading completes,
 * then returns the cached atlas on subsequent calls.
 * 
 * @returns Promise resolving to the world atlas topology data
 * @throws Error if the atlas fails to load
 */
export async function getWorldAtlas(): Promise<WorldAtlas> {
  // Return cached atlas if available
  if (cachedAtlas) {
    return cachedAtlas;
  }

  // Return existing promise if already loading
  if (loadingPromise) {
    return loadingPromise;
  }

  // Start loading
  loadingPromise = import("world-atlas/countries-110m.json")
    .then((mod) => {
      cachedAtlas = mod.default as unknown as WorldAtlas;
      loadingPromise = null; // Clear promise after success
      return cachedAtlas;
    })
    .catch((error) => {
      loadingPromise = null; // Clear promise to allow retry
      throw error;
    });

  return loadingPromise;
}

/**
 * Clears the cached atlas data. Useful for testing or memory management.
 * Under normal circumstances, you should NOT need to call this.
 */
export function clearAtlasCache(): void {
  cachedAtlas = null;
  loadingPromise = null;
}
