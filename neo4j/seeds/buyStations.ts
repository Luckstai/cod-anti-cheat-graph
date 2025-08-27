import { driver } from './neo4jClient';
import { buyStations } from '../../shared/datasets';

export async function createBuyStations(count = 5) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' buyStations dos datasets compartilhados
    const buyStationsToCreate = buyStations.slice(0, count);

    for (let i = 0; i < buyStationsToCreate.length; i++) {
        const buyStation = buyStationsToCreate[i];
        await txc.run(
            `
            CREATE (bs:BuyStation {
                id: $id,
                type: $type,
                description: $description
            })
        `,
            {
                id: (i + 1).toString(),
                ...buyStation
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(
        `✅ ${buyStationsToCreate.length} buy stations criados no Neo4j`
    );
    return buyStationsToCreate.map((buyStation, index) => ({
        id: (index + 1).toString(),
        ...buyStation
    }));
}
