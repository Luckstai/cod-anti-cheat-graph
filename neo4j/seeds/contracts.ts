import { driver } from './neo4jClient';
import { contracts } from '../../shared/datasets';

export async function createContracts(count = 8) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' contracts dos datasets compartilhados
    const contractsToCreate = contracts.slice(0, count);

    for (let i = 0; i < contractsToCreate.length; i++) {
        const contract = contractsToCreate[i];
        await txc.run(
            `
            CREATE (c:Contract {
                id: $id,
                name: $name,
                description: $description,
                rewardCash: $rewardCash,
                rewardItemType: $rewardItemType
            })
        `,
            {
                id: (i + 1).toString(),
                ...contract
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${contractsToCreate.length} contracts criados no Neo4j`);
    return contractsToCreate.map((contract, index) => ({
        id: (index + 1).toString(),
        ...contract
    }));
}
