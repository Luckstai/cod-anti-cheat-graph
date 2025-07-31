import { driver } from './neo4jClient';
import { perkPackages } from '../../shared/datasets';

export async function createPerkPackages(count = 10) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' perkPackages dos datasets compartilhados
    const perkPackagesToCreate = perkPackages.slice(0, count);

    for (let i = 0; i < perkPackagesToCreate.length; i++) {
        const perkPackage = perkPackagesToCreate[i];
        await txc.run(
            `
            CREATE (pp:PerkPackage {
                id: $id,
                name: $name,
                slot1: $slot1,
                slot2: $slot2,
                slot3: $slot3,
                slot4: $slot4
            })
        `,
            {
                id: (i + 1).toString(),
                ...perkPackage
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(
        `✅ ${perkPackagesToCreate.length} perk packages criados no Neo4j`
    );
    return perkPackagesToCreate.map((perkPackage, index) => ({
        id: (index + 1).toString(),
        ...perkPackage
    }));
}
