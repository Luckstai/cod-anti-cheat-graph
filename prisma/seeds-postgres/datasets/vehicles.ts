// prisma/data/vehicles.ts
export interface VehicleData {
  name: string;
  type: "Ground" | "Air" | "Water";
  maxCapacity: number;
}

export const vehicles: VehicleData[] = [
  { name: "Armored UAZ", type: "Ground", maxCapacity: 4 },
  { name: "Passenger UAZ", type: "Ground", maxCapacity: 3 },
  { name: "ATV", type: "Ground", maxCapacity: 1 },
  { name: "Cargo Truck", type: "Ground", maxCapacity: 4 },
  { name: "Tactical Rover", type: "Ground", maxCapacity: 1 },
  { name: "Helicopter", type: "Air", maxCapacity: 4 },
  { name: "Cargo Helicopter", type: "Air", maxCapacity: 6 },
  { name: "Cargo Plane", type: "Air", maxCapacity: 8 },
  { name: "Horse", type: "Ground", maxCapacity: 1 },
  { name: "Boat", type: "Water", maxCapacity: 4 },
];
