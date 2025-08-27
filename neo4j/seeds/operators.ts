import { driver } from './neo4jClient';
import { operators } from '../../shared/datasets';

export async function createOperators(count = 15) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' operators dos datasets compartilhados
    const operatorsToCreate = operators.slice(0, count);

    for (let i = 0; i < operatorsToCreate.length; i++) {
        const operator = operatorsToCreate[i];
        await txc.run(
            `
            CREATE (o:Operator {
                id: $id,
                name: $name,
                faction: $faction,
                subFaction: $subFaction
            })
        `,
            {
                id: (i + 1).toString(),
                ...operator
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${operatorsToCreate.length} operators criados no Neo4j`);
    return operatorsToCreate.map((operator, index) => ({
        id: (index + 1).toString(),
        ...operator
    }));
}
