import { driver } from './neo4jClient';
import { softwareVersions } from '../../shared/datasets/softwaresVersions';

export async function createSoftwareVersions(count = 10) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' softwareVersions dos datasets compartilhados
    const softwareVersionsToCreate = softwareVersions.slice(0, count);

    for (let i = 0; i < softwareVersionsToCreate.length; i++) {
        const softwareVersion = softwareVersionsToCreate[i];
        await txc.run(
            `
            CREATE (sv:SoftwareVersion {
                id: $id,
                version: $version,
                os: $os,
                driverGpu: $driverGpu,
                releaseDate: datetime($releaseDate)
            })
        `,
            {
                id: (i + 1).toString(),
                ...softwareVersion,
                releaseDate: softwareVersion.releaseDate.toISOString()
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(
        `✅ ${softwareVersionsToCreate.length} software versions criados no Neo4j`
    );
    return softwareVersionsToCreate.map((softwareVersion, index) => ({
        id: (index + 1).toString(),
        ...softwareVersion
    }));
}
