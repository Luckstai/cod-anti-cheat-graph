// prisma/data/mapBuyStations.ts
export interface MapBuyStationData {
  mapId: number; // IDs conforme ordem em maps.ts
  buyStationId: number; // IDs conforme ordem em buyStations.ts
  spawnLocation: { latitude: number; longitude: number };
}

// maps.ts IDs: 1=Verdansk, 2=Rebirth Island
// buyStations.ts IDs: 1=fixed, 2=fixed, 3=deployable, 4=fixed
export const mapBuyStations: MapBuyStationData[] = [
  // Verdansk
  {
    mapId: 1,
    buyStationId: 1,
    spawnLocation: { latitude: 46.78, longitude: -73.979 },
  },
  {
    mapId: 1,
    buyStationId: 2,
    spawnLocation: { latitude: 46.795, longitude: -73.955 },
  },
  {
    mapId: 1,
    buyStationId: 3,
    spawnLocation: { latitude: 46.77, longitude: -73.965 },
  },

  // Rebirth Island
  {
    mapId: 2,
    buyStationId: 1,
    spawnLocation: { latitude: 38.706, longitude: -76.36 },
  },
  {
    mapId: 2,
    buyStationId: 5,
    spawnLocation: { latitude: 38.71, longitude: -76.353 },
  },
  {
    mapId: 2,
    buyStationId: 3,
    spawnLocation: { latitude: 38.708, longitude: -76.358 },
  },
];
