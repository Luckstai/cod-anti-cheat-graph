import { driver } from './neo4jClient';
import { gameModes } from '../../shared/datasets';

export async function createGameModes(count = 6) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' gameModes dos datasets compartilhados
    const gameModesToCreate = gameModes.slice(0, count);

    for (let i = 0; i < gameModesToCreate.length; i++) {
        const gameMode = gameModesToCreate[i];
        await txc.run(
            `
            CREATE (gm:GameMode {
                id: $id,
                name: $name,
                description: $description,
                durationMinutes: $durationMinutes,
                minPlayers: $minPlayers,
                maxPlayers: $maxPlayers
            })
        `,
            {
                id: (i + 1).toString(),
                ...gameMode
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${gameModesToCreate.length} game modes criados no Neo4j`);
    return gameModesToCreate.map((gameMode, index) => ({
        id: (index + 1).toString(),
        ...gameMode
    }));
}
