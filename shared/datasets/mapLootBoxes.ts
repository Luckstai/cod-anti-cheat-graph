// prisma/data/mapLootBoxes.ts
export interface MapLootBoxData {
  mapId: number; // IDs conforme ordem em maps.ts
  lootBoxTypeId: number; // IDs conforme ordem em lootBoxTypes.ts
  spawnLocation: {
    latitude: number;
    longitude: number;
  };
}

// maps.ts IDs: 1=Verdansk, 2=Rebirth Island, 3=Urzikstan, 4=Fortune's Keep, 5=Fortaleza, 6=Vondel, 7=Ashika Island
// lootBoxTypes.ts IDs: 1=Standard, 2=Advanced, 3=Premium, 4=Legendary
export const mapLootBoxes: MapLootBoxData[] = [
  // Verdansk: Standard and Advanced
  {
    mapId: 1,
    lootBoxTypeId: 1,
    spawnLocation: { latitude: 46.782, longitude: -73.975 },
  },
  {
    mapId: 1,
    lootBoxTypeId: 1,
    spawnLocation: { latitude: 46.789, longitude: -73.962 },
  },
  {
    mapId: 1,
    lootBoxTypeId: 2,
    spawnLocation: { latitude: 46.8, longitude: -73.97 },
  },
  {
    mapId: 1,
    lootBoxTypeId: 2,
    spawnLocation: { latitude: 46.795, longitude: -73.98 },
  },

  // Verdansk: Premium & Legendary
  {
    mapId: 1,
    lootBoxTypeId: 3,
    spawnLocation: { latitude: 46.787, longitude: -73.988 },
  },
  {
    mapId: 1,
    lootBoxTypeId: 4,
    spawnLocation: { latitude: 46.77, longitude: -73.96 },
  },

  // Rebirth Island: Standard and Advanced
  {
    mapId: 2,
    lootBoxTypeId: 1,
    spawnLocation: { latitude: 38.705, longitude: -76.36 },
  },
  {
    mapId: 2,
    lootBoxTypeId: 2,
    spawnLocation: { latitude: 38.7065, longitude: -76.3625 },
  },

  // Rebirth Island: Premium
  {
    mapId: 2,
    lootBoxTypeId: 3,
    spawnLocation: { latitude: 38.704, longitude: -76.361 },
  },
];
