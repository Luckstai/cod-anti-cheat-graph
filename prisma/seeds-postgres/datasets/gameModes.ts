// prisma/data/gameModes.ts
export interface GameModeData {
  name: string;
  description: string;
  durationMinutes: number;
  minPlayers: number;
  maxPlayers: number;
}

export const gameModes: GameModeData[] = [
  {
    name: "Battle Royale",
    description:
      "Classic large-scale mode with up to 150 players; no respawns.",
    durationMinutes: 25,
    minPlayers: 1,
    maxPlayers: 150,
  },
  {
    name: "Resurgence",
    description:
      "Squad-based mode with fast respawns while one teammate remains alive.",
    durationMinutes: 15,
    minPlayers: 1,
    maxPlayers: 44,
  },
  {
    name: "Plunder",
    description:
      "Cash gathering mode; squads respawn indefinitely until timer expires.",
    durationMinutes: 20,
    minPlayers: 4,
    maxPlayers: 100,
  },
  {
    name: "Bootcamp",
    description:
      "Training mode with bots to help new players learn the basics.",
    durationMinutes: 10,
    minPlayers: 1,
    maxPlayers: 20,
  },
];
