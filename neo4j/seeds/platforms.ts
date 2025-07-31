import { driver } from './neo4jClient';
import { platforms } from '../../shared/datasets';

export async function createPlatforms() {
    const session = driver.session();
    const txc = session.beginTransaction();
    for (let i = 0; i < platforms.length; i++) {
        const platform = platforms[i];
        await txc.run(`CREATE (p:Platform {id: $id, name: $name})`, {
            id: (i + 1).toString(),
            name: platform.name
        });
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${platforms.length} platforms criadas no Neo4j`);
    return platforms.map((platform, index) => ({
        id: (index + 1).toString(),
        ...platform
    }));
}
