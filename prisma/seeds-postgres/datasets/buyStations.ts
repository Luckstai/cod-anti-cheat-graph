// prisma/data/buyStations.ts
export interface BuyStationData {
  type: "fixed" | "deployable";
  description: string;
}

export const buyStations: BuyStationData[] = [
  {
    type: "fixed",
    description:
      "Standard Buy Station located at major POIs for purchasing equipment and revives.",
  },
  {
    type: "fixed",
    description: "Buy Station with advanced loadout drops and high-value gear.",
  },
  {
    type: "deployable",
    description:
      "Portable Buy Station that can be placed by players anywhere on the map.",
  },
  {
    type: "fixed",
    description:
      "High-tier Buy Station offering exclusive killstreaks and heavy weapons.",
  },
  {
    type: "deployable",
    description: "Emergency Buy Station for quick redeploys and armor restock.",
  },
];
