export interface MapContractData {
  mapId: number; // IDs conforme ordem em maps.ts
  contractId: number; // IDs conforme ordem em contracts.ts
  spawnLocation: {
    // coordenadas aproximadas
    latitude: number;
    longitude: number;
  };
}

// maps.ts IDs: 1=Verdansk, 2=Rebirth Island
// contracts.ts IDs: 1=Scavenger, 2=Bounty, 3=Recon, 4=Supply Run, 5=Most Wanted, 6=Data Upload, 7=Hot Drop, 8=Asset Recovery
export const mapContracts: MapContractData[] = [
  // Verdansk
  {
    mapId: 1,
    contractId: 1,
    spawnLocation: { latitude: 46.785, longitude: -73.964 },
  },
  {
    mapId: 1,
    contractId: 2,
    spawnLocation: { latitude: 46.815, longitude: -74.025 },
  },
  {
    mapId: 1,
    contractId: 3,
    spawnLocation: { latitude: 46.75, longitude: -73.98 },
  },
  // Rebirth Island
  {
    mapId: 2,
    contractId: 4,
    spawnLocation: { latitude: 38.7077, longitude: -76.3575 },
  },
  {
    mapId: 2,
    contractId: 5,
    spawnLocation: { latitude: 38.704, longitude: -76.363 },
  },
];
