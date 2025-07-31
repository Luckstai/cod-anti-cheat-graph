import { driver } from './neo4jClient';
import { maps } from '../../shared/datasets';

export async function createMaps(count = 8) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' maps dos datasets compartilhados
    const mapsToCreate = maps.slice(0, count);

    for (let i = 0; i < mapsToCreate.length; i++) {
        const map = mapsToCreate[i];
        await txc.run(
            `
            CREATE (m:Map {
                id: $id,
                name: $name,
                sizeKm2: $sizeKm2,
                hasGulag: $hasGulag,
                description: $description
            })
        `,
            {
                id: (i + 1).toString(),
                ...map
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${mapsToCreate.length} maps criados no Neo4j`);
    return mapsToCreate.map((map, index) => ({
        id: (index + 1).toString(),
        ...map
    }));
}
