import { driver } from './neo4jClient';
import { hardwareConfigs } from '../../shared/datasets';

export async function createHardwares(count = 20) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' hardwareConfigs dos datasets compartilhados
    const hardwareConfigsToCreate = hardwareConfigs.slice(0, count);

    for (let i = 0; i < hardwareConfigsToCreate.length; i++) {
        const hardware = hardwareConfigsToCreate[i];
        await txc.run(
            `
            CREATE (h:Hardware {
                id: $id,
                cpu: $cpu,
                gpu: $gpu,
                ramGb: $ramGb,
                diskGb: $diskGb,
                os: $os,
                displayType: $displayType,
                screenResolution: $screenResolution,
                fieldOfView: $fieldOfView,
                isConsole: $isConsole
            })
        `,
            {
                id: (i + 1).toString(),
                ...hardware
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(
        `✅ ${hardwareConfigsToCreate.length} hardwares criados no Neo4j`
    );
    return hardwareConfigsToCreate.map((hardware, index) => ({
        id: (index + 1).toString(),
        ...hardware
    }));
}
