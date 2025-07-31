import { driver } from './neo4jClient';
import { weapons } from '../../shared/datasets';

export async function createWeapons(count = 20) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' weapons dos datasets compartilhados
    const weaponsToCreate = weapons.slice(0, count);

    for (let i = 0; i < weaponsToCreate.length; i++) {
        const weapon = weaponsToCreate[i];
        await txc.run(
            `
            CREATE (w:Weapon {
                id: $id,
                name: $name,
                type: $type,
                damage: $damage,
                accuracy: $accuracy,
                range: $range,
                control: $control,
                mobility: $mobility
            })
        `,
            {
                id: (i + 1).toString(),
                ...weapon
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${weaponsToCreate.length} weapons criados no Neo4j`);
    return weaponsToCreate.map((weapon, index) => ({
        id: (index + 1).toString(),
        ...weapon
    }));
}
