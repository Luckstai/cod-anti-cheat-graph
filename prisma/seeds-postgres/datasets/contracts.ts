export interface ContractData {
  name: string;
  description: string;
  rewardCash: number;
  rewardItemType: string;
}

export const contracts: ContractData[] = [
  {
    name: "Scavenger",
    description: "Collect cash from marked loot caches.",
    rewardCash: 1000,
    rewardItemType: "cash",
  },
  {
    name: "Bounty",
    description: "Eliminate target player marked on map.",
    rewardCash: 2000,
    rewardItemType: "xp",
  },
  {
    name: "Recon",
    description: "Hold an area to reveal all enemies nearby.",
    rewardCash: 1500,
    rewardItemType: "killstreak",
  },
  {
    name: "Supply Run",
    description: "Deliver supplies to a buy station.",
    rewardCash: 1200,
    rewardItemType: "equipment",
  },
  {
    name: "Most Wanted",
    description: "Avoid being killed for 3 minutes.",
    rewardCash: 1800,
    rewardItemType: "armor",
  },
  {
    name: "Data Upload",
    description: "Hack a computer to upload intel.",
    rewardCash: 1300,
    rewardItemType: "cash",
  },
  {
    name: "Hot Drop",
    description: "Land at specified POI under enemy fire.",
    rewardCash: 1100,
    rewardItemType: "loadout",
  },
  {
    name: "Asset Recovery",
    description: "Collect a high-value item and secure it.",
    rewardCash: 1600,
    rewardItemType: "equipment",
  },
];
