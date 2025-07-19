// prisma/data/lootBoxContents.ts
export interface LootBoxContentData {
  lootBoxTypeId: number;
  contentType:
    | "weapon"
    | "ammo"
    | "cash"
    | "killstreak"
    | "armor"
    | "equipment"
    | "loadout";
  minQuantity: number;
  maxQuantity: number;
}

// lootBoxTypes.ts IDs: 1=Standard Loot Box, 2=Advanced Loot Box, 3=Premium Loot Box, 4=Legendary Loot Box
export const lootBoxContents: LootBoxContentData[] = [
  // Basic Loot Box: mostly ammo and small cash
  { lootBoxTypeId: 1, contentType: "ammo", minQuantity: 30, maxQuantity: 90 },
  { lootBoxTypeId: 1, contentType: "cash", minQuantity: 100, maxQuantity: 500 },
  {
    lootBoxTypeId: 1,
    contentType: "equipment",
    minQuantity: 1,
    maxQuantity: 1,
  },

  // Advanced Loot Box: weapons, more ammo, medium cash
  { lootBoxTypeId: 2, contentType: "weapon", minQuantity: 1, maxQuantity: 1 },
  { lootBoxTypeId: 2, contentType: "ammo", minQuantity: 60, maxQuantity: 120 },
  {
    lootBoxTypeId: 2,
    contentType: "cash",
    minQuantity: 500,
    maxQuantity: 1500,
  },
  {
    lootBoxTypeId: 2,
    contentType: "equipment",
    minQuantity: 1,
    maxQuantity: 2,
  },

  // Premium Loot Box: killstreaks, high-tier weapons, large cash
  {
    lootBoxTypeId: 3,
    contentType: "killstreak",
    minQuantity: 1,
    maxQuantity: 2,
  },
  { lootBoxTypeId: 3, contentType: "weapon", minQuantity: 1, maxQuantity: 2 },
  {
    lootBoxTypeId: 3,
    contentType: "cash",
    minQuantity: 1500,
    maxQuantity: 3000,
  },
  { lootBoxTypeId: 3, contentType: "armor", minQuantity: 2, maxQuantity: 3 },

  // Legendary Loot Box: loadout drops, maximum cash, top-tier equipment
  { lootBoxTypeId: 4, contentType: "loadout", minQuantity: 1, maxQuantity: 1 },
  { lootBoxTypeId: 4, contentType: "armor", minQuantity: 3, maxQuantity: 3 },
  {
    lootBoxTypeId: 4,
    contentType: "cash",
    minQuantity: 3000,
    maxQuantity: 5000,
  },
  {
    lootBoxTypeId: 4,
    contentType: "killstreak",
    minQuantity: 2,
    maxQuantity: 3,
  },
];
