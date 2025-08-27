import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

export interface PlayerSeed {
    id: string;
    username: string; // visível para queries
    name: string; // alias para facilitar (Browser/Bloom)
    level: number;
    prestige: number;
    xp: number;
    playerType: 'common' | 'pro' | 'bot';
    inputDevice: 'Keyboard+Mouse' | 'Controller';
    behaviorPattern:
        | 'highPerformers'
        | 'inconsistent'
        | 'subtle'
        | 'temporal'
        | 'normal';
    timePlayed: number; // horas totais (para heurística "conta nova")
    createdAt: string; // ISO datetime
}

export async function createPlayers(count = 500): Promise<PlayerSeed[]> {
    const session = driver.session();

    // Garante usernames únicos
    const usernames = new Set<string>();
    const players: PlayerSeed[] = [];

    for (let i = 0; i < count; i++) {
        let username: string;
        let attempts = 0;
        do {
            // faker.internet.username() (v8+) -> se o teu faker for mais antigo, use internet.userName()
            username = faker.internet.username();
            attempts++;
            if (attempts > 100) username += `_${Date.now()}`;
        } while (usernames.has(username));
        usernames.add(username);

        const behaviorPattern: PlayerSeed['behaviorPattern'] =
            faker.helpers.arrayElement([
                'highPerformers',
                'inconsistent',
                'subtle',
                'temporal',
                'normal'
            ]);

        const level = faker.number.int({ min: 1, max: 1000 });
        const prestige = faker.number.int({ min: 0, max: 20 });

        players.push({
            id: faker.string.uuid(),
            username,
            name: username, // alias para facilitar nas consultas (p.name)
            level,
            prestige,
            xp: faker.number.int({ min: 0, max: 10_000_000 }),
            playerType: faker.helpers.arrayElement(['common', 'pro', 'bot']),
            inputDevice: faker.helpers.arrayElement([
                'Keyboard+Mouse',
                'Controller'
            ]),
            behaviorPattern,
            timePlayed: faker.number.float({
                min: 1,
                max: 200,
                fractionDigits: 2
            }),
            createdAt: faker.date.recent({ days: 120 }).toISOString() // últimos ~120 dias
        });
    }

    // Batch insert com UNWIND (bem mais eficiente)
    const cypher = `
    UNWIND $rows AS row
    CREATE (p:Player {
      id: row.id,
      username: row.username,
      name: row.name,
      level: row.level,
      prestige: row.prestige,
      xp: row.xp,
      playerType: row.playerType,
      inputDevice: row.inputDevice,
      behaviorPattern: row.behaviorPattern,
      timePlayed: row.timePlayed,
      createdAt: datetime(row.createdAt)
    })
  `;

    try {
        await session.run(cypher, { rows: players });
        console.log(`✅ ${players.length} players criados no Neo4j`);
        return players;
    } finally {
        await session.close();
    }
}
