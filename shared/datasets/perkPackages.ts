// prisma/data/perkPackages.ts
export interface PerkPackageData {
  name: string;
  slot1: number;
  slot2: number;
  slot3: number;
  slot4: number;
}

// IDs correspond to insertion order in prisma/data/perks.ts (first perk has id=1, second id=2, etc.)
export const perkPackages: PerkPackageData[] = [
  {
    name: "Early Game Scout",
    slot1: 10, // Double Time
    slot2: 12, // Focus
    slot3: 19, // Cold-Blooded
    slot4: 26, // Combat Scout
  },
  {
    name: "Vanguard Operator",
    slot1: 5, // Battle Hardened
    slot2: 6, // E.O.D.
    slot3: 14, // Quick Fix
    slot4: 28, // High Alert
  },
  {
    name: "Heavy Support",
    slot1: 3, // Shrapnel
    slot2: 8, // Spotter
    slot3: 18, // Resupply
    slot4: 27, // Birdseye
  },
  {
    name: "Mobile Warrior",
    slot1: 9, // Sleight of Hand
    slot2: 10, // Double Time
    slot3: 20, // Stalker
    slot4: 23, // Ghost
  },
  {
    name: "Late Game Finisher",
    slot1: 6, // E.O.D.
    slot2: 9, // Sleight of Hand
    slot3: 17, // Tempered
    slot4: 28, // High Alert
  },
];
