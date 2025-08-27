import { driver } from './neo4jClient';
import { perks } from '../../shared/datasets';

export async function createPerks(count = 20) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' perks dos datasets compartilhados
    const perksToCreate = perks.slice(0, count);

    for (let i = 0; i < perksToCreate.length; i++) {
        const perk = perksToCreate[i];
        await txc.run(
            `
            CREATE (p:Perk {
                id: $id,
                name: $name,
                slot: $slot,
                description: $description
            })
        `,
            {
                id: (i + 1).toString(),
                ...perk
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${perksToCreate.length} perks criados no Neo4j`);
    return perksToCreate.map((perk, index) => ({
        id: (index + 1).toString(),
        ...perk
    }));
}
