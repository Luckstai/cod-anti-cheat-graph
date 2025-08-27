// prisma/data/perks.ts
export interface PerkData {
  id: number; // opcional, pode ser omitido ao criar
  name: string;
  slot: number;
  description: string;
}

export const perks: Omit<PerkData, "id">[] = [
  // Slot 1 & 2
  {
    name: "Mountaineer",
    slot: 1,
    description: "Reduced vehicle repair time; increased fueling speed.",
  },
  {
    name: "Mechanic",
    slot: 1,
    description: "See enemy equipment through walls; hack enemy claymores.",
  },
  {
    name: "Shrapnel",
    slot: 1,
    description:
      "Explosive damage delays enemy health regen and slows movement.",
  },
  {
    name: "Scavenger",
    slot: 1,
    description: "Collect ammo, armor plates, and cash from dead operators.",
  },
  {
    name: "Battle Hardened",
    slot: 1,
    description: "Reduce effects of flash, stun, EMP, gas.",
  },
  {
    name: "E.O.D.",
    slot: 1,
    description: "Reduced damage from non-killstreak explosives.",
  },
  {
    name: "Strong Arm",
    slot: 1,
    description: "Throw equipment farther; preview trajectory.",
  },
  {
    name: "Spotter",
    slot: 1,
    description: "Spot enemy equipment and killstreaks through walls.",
  },
  { name: "Sleight of Hand", slot: 1, description: "Reload faster." },
  {
    name: "Double Time",
    slot: 1,
    description: "Increases Tactical Sprint duration.",
  },
  {
    name: "Irradiated",
    slot: 1,
    description: "Move faster and take less damage in gas.",
  },
  {
    name: "Focus",
    slot: 1,
    description: "Reduce flinch when aiming down sights.",
  },

  // Slot 3
  {
    name: "Escapist",
    slot: 3,
    description: "Move faster when downed and prone.",
  },
  {
    name: "Quick Fix",
    slot: 3,
    description: "Killing or inserting plate starts health regen.",
  },
  {
    name: "Tracker",
    slot: 3,
    description: "Enemies leave footprints and death markers.",
  },
  {
    name: "Survivor",
    slot: 3,
    description: "Faster revive speed; reduced cash lost on death.",
  },
  {
    name: "Tempered",
    slot: 3,
    description: "Refill armor plates to full (2 plates).",
  },
  { name: "Resupply", slot: 3, description: "Recharge equipment over time." },
  {
    name: "Cold-Blooded",
    slot: 3,
    description: "Undetectable by thermal optics and recon drones.",
  },
  {
    name: "Stalker",
    slot: 3,
    description: "Move faster while aiming and strafing.",
  },
  {
    name: "Payout",
    slot: 3,
    description: "Contracts pay more cash; UAV towers cost less.",
  },
  { name: "Primed", slot: 3, description: "Improve ADS movement speed." },

  // Slot 4
  {
    name: "Ghost",
    slot: 4,
    description: "Blocks detection by UAVs, radars while moving.",
  },
  {
    name: "Shrouded",
    slot: 4,
    description: "Drop a smoke when entering downed state.",
  },
  {
    name: "Faculty",
    slot: 4,
    description: "Delay triggered explosives while sprinting.",
  },
  {
    name: "Combat Scout",
    slot: 4,
    description: "Bullets briefly mark enemies for your squad.",
  },
  {
    name: "Birdseye",
    slot: 4,
    description: "UAVs scan faster and show enemy heading.",
  },
  {
    name: "High Alert",
    slot: 4,
    description: "Vision pulses when spotted by enemy.",
  },
  {
    name: "Resolute",
    slot: 4,
    description: "Damage taken grants a short movement speed buff.",
  },
];
