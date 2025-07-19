// prisma/data/weapons.ts
export interface WeaponData {
  name: string;
  type:
    | "Assault Rifle"
    | "SMG"
    | "LMG"
    | "Sniper Rifle"
    | "Shotgun"
    | "Marksman Rifle"
    | "Handgun"
    | "Launcher"
    | "Melee";
  damage: number;
  accuracy: number;
  range: number;
  control: number;
  mobility: number;
}

export const weapons: WeaponData[] = [
  {
    name: "M4A1",
    type: "Assault Rifle",
    damage: 42,
    accuracy: 78,
    range: 65,
    control: 70,
    mobility: 60,
  },
  {
    name: "AK-47",
    type: "Assault Rifle",
    damage: 47,
    accuracy: 68,
    range: 70,
    control: 60,
    mobility: 55,
  },
  {
    name: "FR 5.56",
    type: "Assault Rifle",
    damage: 38,
    accuracy: 80,
    range: 60,
    control: 75,
    mobility: 65,
  },
  {
    name: "Grau 5.56",
    type: "Assault Rifle",
    damage: 40,
    accuracy: 82,
    range: 62,
    control: 78,
    mobility: 63,
  },
  {
    name: "Krig 6",
    type: "Assault Rifle",
    damage: 41,
    accuracy: 85,
    range: 64,
    control: 80,
    mobility: 62,
  },

  {
    name: "MP5",
    type: "SMG",
    damage: 35,
    accuracy: 75,
    range: 45,
    control: 85,
    mobility: 80,
  },
  {
    name: "MP7",
    type: "SMG",
    damage: 33,
    accuracy: 78,
    range: 48,
    control: 88,
    mobility: 82,
  },
  {
    name: "Uzi",
    type: "SMG",
    damage: 28,
    accuracy: 65,
    range: 40,
    control: 75,
    mobility: 85,
  },
  {
    name: "P90",
    type: "SMG",
    damage: 30,
    accuracy: 70,
    range: 50,
    control: 80,
    mobility: 78,
  },
  {
    name: "FFAR 1",
    type: "SMG",
    damage: 34,
    accuracy: 72,
    range: 46,
    control: 83,
    mobility: 79,
  },

  {
    name: "M13B",
    type: "LMG",
    damage: 36,
    accuracy: 70,
    range: 55,
    control: 65,
    mobility: 50,
  },
  {
    name: "Bruen Mk9",
    type: "LMG",
    damage: 43,
    accuracy: 60,
    range: 75,
    control: 55,
    mobility: 45,
  },
  {
    name: "PKM",
    type: "LMG",
    damage: 44,
    accuracy: 58,
    range: 78,
    control: 50,
    mobility: 40,
  },

  {
    name: "AX-50",
    type: "Sniper Rifle",
    damage: 150,
    accuracy: 95,
    range: 100,
    control: 40,
    mobility: 30,
  },
  {
    name: "HDR",
    type: "Sniper Rifle",
    damage: 145,
    accuracy: 93,
    range: 98,
    control: 42,
    mobility: 28,
  },
  {
    name: "Kar98k",
    type: "Sniper Rifle",
    damage: 125,
    accuracy: 90,
    range: 95,
    control: 60,
    mobility: 35,
  },

  {
    name: "R9-0 Shotgun",
    type: "Shotgun",
    damage: 160,
    accuracy: 45,
    range: 15,
    control: 30,
    mobility: 50,
  },
  {
    name: "725",
    type: "Shotgun",
    damage: 170,
    accuracy: 40,
    range: 12,
    control: 25,
    mobility: 45,
  },
  {
    name: "Gallo SA12",
    type: "Shotgun",
    damage: 150,
    accuracy: 50,
    range: 18,
    control: 35,
    mobility: 55,
  },

  {
    name: "MK2 Carbine",
    type: "Marksman Rifle",
    damage: 110,
    accuracy: 85,
    range: 80,
    control: 55,
    mobility: 40,
  },
  {
    name: "Crossbow",
    type: "Marksman Rifle",
    damage: 190,
    accuracy: 92,
    range: 90,
    control: 30,
    mobility: 25,
  },

  {
    name: "X16",
    type: "Handgun",
    damage: 45,
    accuracy: 75,
    range: 40,
    control: 70,
    mobility: 65,
  },
  {
    name: "1911",
    type: "Handgun",
    damage: 50,
    accuracy: 72,
    range: 38,
    control: 65,
    mobility: 60,
  },

  {
    name: "RPG-7",
    type: "Launcher",
    damage: 200,
    accuracy: 30,
    range: 60,
    control: 20,
    mobility: 20,
  },
  {
    name: "Strela-P",
    type: "Launcher",
    damage: 210,
    accuracy: 28,
    range: 58,
    control: 18,
    mobility: 18,
  },

  {
    name: "Combat Knife",
    type: "Melee",
    damage: 80,
    accuracy: 100,
    range: 5,
    control: 100,
    mobility: 100,
  },
];
