import { driver } from './neo4jClient';
import { vehicles } from '../../shared/datasets';

export async function createVehicles(count = 10) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' vehicles dos datasets compartilhados
    const vehiclesToCreate = vehicles.slice(0, count);

    for (let i = 0; i < vehiclesToCreate.length; i++) {
        const vehicle = vehiclesToCreate[i];
        await txc.run(
            `
            CREATE (v:Vehicle {
                id: $id,
                name: $name,
                type: $type,
                maxCapacity: $maxCapacity
            })
        `,
            {
                id: (i + 1).toString(),
                ...vehicle
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${vehiclesToCreate.length} vehicles criados no Neo4j`);
    return vehiclesToCreate.map((vehicle, index) => ({
        id: (index + 1).toString(),
        ...vehicle
    }));
}
