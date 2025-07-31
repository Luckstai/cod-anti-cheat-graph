import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

interface PlayerSeed {
    id: string;
    username: string;
    level: number;
    prestige: number;
    xp: number;
    playerType: 'common' | 'pro' | 'bot';
    inputDevice: 'Keyboard+Mouse' | 'Controller';
}

export async function createPlayers(count = 500) {
    const session = driver.session();
    const usernames = new Set<string>();
    const players: PlayerSeed[] = [];

    for (let i = 0; i < count; i++) {
        let username;
        let attempts = 0;
        do {
            username = faker.internet.username();
            attempts++;
            if (attempts > 100) username += Date.now();
        } while (usernames.has(username));
        usernames.add(username);

        players.push({
            id: faker.string.uuid(),
            username,
            level: faker.number.int({ min: 1, max: 1000 }),
            prestige: faker.number.int({ min: 0, max: 20 }),
            xp: faker.number.int({ min: 0, max: 10000000 }),
            playerType: faker.helpers.arrayElement(['common', 'pro', 'bot']),
            inputDevice: faker.helpers.arrayElement([
                'Keyboard+Mouse',
                'Controller'
            ])
        });
    }

    // Batch insert
    const txc = session.beginTransaction();
    for (const player of players) {
        await txc.run(
            `CREATE (p:Player {
        id: $id,
        username: $username,
        level: $level,
        prestige: $prestige,
        xp: $xp,
        playerType: $playerType,
        inputDevice: $inputDevice
      })`,
            player
        );
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${players.length} players criados no Neo4j`);
    return players;
}
