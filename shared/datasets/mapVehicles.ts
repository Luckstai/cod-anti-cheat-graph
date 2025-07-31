// prisma/data/mapVehicles.ts
export interface MapVehicleData {
  mapId: number; // IDs conforme ordem em maps.ts
  vehicleId: number; // IDs conforme ordem em vehicles.ts
  spawnLocation: {
    latitude: number;
    longitude: number;
  };
}

// maps.ts IDs: 1=Verdansk, 2=Rebirth Island
// vehicles.ts IDs: 1=Armored UAZ, 2=Passenger UAZ, 3=ATV, 4=Cargo Truck,
// 5=Tactical Rover, 6=Helicopter, 7=Cargo Helicopter, 8=Cargo Plane,
// 9=Horse, 10=Boat
export const mapVehicles: MapVehicleData[] = [
  // Verdansk (1)
  {
    mapId: 1,
    vehicleId: 1,
    spawnLocation: { latitude: 46.7805, longitude: -73.971 },
  },
  {
    mapId: 1,
    vehicleId: 3,
    spawnLocation: { latitude: 46.785, longitude: -73.965 },
  },
  {
    mapId: 1,
    vehicleId: 6,
    spawnLocation: { latitude: 46.79, longitude: -73.96 },
  },

  // Rebirth Island (2)
  {
    mapId: 2,
    vehicleId: 2,
    spawnLocation: { latitude: 38.7068, longitude: -76.3582 },
  },
  {
    mapId: 2,
    vehicleId: 5,
    spawnLocation: { latitude: 38.7075, longitude: -76.3595 },
  },
  {
    mapId: 2,
    vehicleId: 6,
    spawnLocation: { latitude: 38.7045, longitude: -76.3608 },
  },
];
