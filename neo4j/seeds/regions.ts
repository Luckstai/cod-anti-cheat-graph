import { driver } from './neo4jClient';
import { regions } from '../../shared/datasets';

export async function createRegions() {
    const session = driver.session();
    const txc = session.beginTransaction();
    for (let i = 0; i < regions.length; i++) {
        const region = regions[i];
        await txc.run(`CREATE (r:Region {id: $id, name: $name})`, {
            id: (i + 1).toString(),
            name: region.name
        });
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${regions.length} regions criadas no Neo4j`);
    return regions.map((region, index) => ({
        id: (index + 1).toString(),
        ...region
    }));
}
