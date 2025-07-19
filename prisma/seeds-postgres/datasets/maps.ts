// prisma/data/maps.ts
export interface MapData {
  name: string;
  sizeKm2: number;
  hasGulag: boolean;
  description: string;
}

export const maps: MapData[] = [
  {
    name: "Verdansk",
    sizeKm2: 9.0,
    hasGulag: true,
    description:
      "Large map featuring urban areas, military base, and rural regions.",
  },
  {
    name: "Rebirth Island",
    sizeKm2: 3.0,
    hasGulag: true,
    description:
      "Compact island map with close-quarters combat and high intensity.",
  },
];
