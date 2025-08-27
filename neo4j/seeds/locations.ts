import { driver } from './neo4jClient';
import { locations } from '../../shared/datasets';

export async function createLocations(count = 50) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' locations dos datasets compartilhados
    const locationsToCreate = locations.slice(0, count);

    for (let i = 0; i < locationsToCreate.length; i++) {
        const location = locationsToCreate[i];
        await txc.run(
            `
            CREATE (l:Location {
                id: $id,
                country: $country,
                countryCode: $countryCode,
                region: $region,
                city: $city,
                latitude: $latitude,
                longitude: $longitude
            })
        `,
            {
                id: (i + 1).toString(),
                ...location
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${locationsToCreate.length} locations criadas no Neo4j`);
    return locationsToCreate.map((loc, index) => ({
        id: (index + 1).toString(),
        ...loc
    }));
}
