// prisma/data/teamSizeOptions.ts
export interface TeamSizeOptionData {
  label: string;
  playersPerTeam: number;
}

export const teamSizeOptions: TeamSizeOptionData[] = [
  { label: "Solo", playersPerTeam: 1 },
  { label: "Duo", playersPerTeam: 2 },
  { label: "Trio", playersPerTeam: 3 },
  { label: "Quad", playersPerTeam: 4 },
];
