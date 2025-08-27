import { driver } from './neo4jClient';
import { lootBoxTypes } from '../../shared/datasets';

export async function createLootBoxTypes(count = 6) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' lootBoxTypes dos datasets compartilhados
    const lootBoxTypesToCreate = lootBoxTypes.slice(0, count);

    for (let i = 0; i < lootBoxTypesToCreate.length; i++) {
        const lootBoxType = lootBoxTypesToCreate[i];
        await txc.run(
            `
            CREATE (lbt:LootBoxType {
                id: $id,
                name: $name,
                tier: $tier,
                color: $color
            })
        `,
            {
                id: (i + 1).toString(),
                ...lootBoxType
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(
        `✅ ${lootBoxTypesToCreate.length} loot box types criados no Neo4j`
    );
    return lootBoxTypesToCreate.map((lootBoxType, index) => ({
        id: (index + 1).toString(),
        ...lootBoxType
    }));
}
