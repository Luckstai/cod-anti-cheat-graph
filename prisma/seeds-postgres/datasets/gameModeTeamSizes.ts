// prisma/data/gameModeTeamSizes.ts
export interface GameModeTeamSizeData {
  gameModeId: number;
  teamSizeOptionId: number;
}

// Os IDs referem-se à ordem de definição em gameModes.ts e teamSizeOptions.ts:
// GameModes: 1=Battle Royale, 2=Resurgence, 3=Plunder 4=Bootcamp,
// TeamSizeOptions: 1=Solo, 2=Duo, 3=Trio, 4=Quad
export const gameModeTeamSizes: GameModeTeamSizeData[] = [
  // Battle Royale: solos e quads
  { gameModeId: 1, teamSizeOptionId: 1 },
  { gameModeId: 1, teamSizeOptionId: 2 },
  { gameModeId: 1, teamSizeOptionId: 3 },
  { gameModeId: 1, teamSizeOptionId: 4 },

  // Resurgence: solos, duos, trios, quads
  { gameModeId: 2, teamSizeOptionId: 1 },
  { gameModeId: 2, teamSizeOptionId: 2 },
  { gameModeId: 2, teamSizeOptionId: 3 },
  { gameModeId: 2, teamSizeOptionId: 4 },

  // Plunder: quads
  { gameModeId: 3, teamSizeOptionId: 4 },

  // Bootcamp: quads
  { gameModeId: 4, teamSizeOptionId: 4 },
];
