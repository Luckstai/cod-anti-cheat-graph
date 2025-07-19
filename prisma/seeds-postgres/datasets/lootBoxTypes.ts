// prisma/data/lootBoxTypes.ts
export interface LootBoxTypeData {
  name: string;
  tier: "basic" | "good" | "rare" | "legendary";
  color: "white" | "blue" | "purple" | "gold";
}

export const lootBoxTypes: LootBoxTypeData[] = [
  { name: "Standard Loot Box", tier: "basic", color: "white" },
  { name: "Advanced Loot Box", tier: "good", color: "blue" },
  { name: "Premium Loot Box", tier: "rare", color: "purple" },
  { name: "Legendary Loot Box", tier: "legendary", color: "gold" },
];
