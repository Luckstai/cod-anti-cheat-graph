import neo4j from 'neo4j-driver';

const sourceDriver = neo4j.driver(
    'bolt://localhost:7687',
    neo4j.auth.basic('neo4j', 'securepassword')
);

const targetDriver = neo4j.driver(
    'neo4j+s://28ffec3e.databases.neo4j.io',
    neo4j.auth.basic('neo4j', 'rru_Sj2xbiMNOPyFi8ebTGZK1JclDfSs8aRG-JQbPJQ')
);

async function migrate() {
    const sourceSession = sourceDriver.session();
    const targetSession = targetDriver.session();

    try {
        console.log('🚀 Iniciando migração de nós...');

        const nodesResult = await sourceSession.run(`MATCH (n) RETURN n`);
        const totalNodes = nodesResult.records.length;
        console.log(`📦 Total de nós encontrados: ${totalNodes}`);

        let createdNodes = 0;
        for (const [i, record] of nodesResult.records.entries()) {
            const node = record.get('n');
            const labels = node.labels;
            const properties = node.properties;
            const tempId = node.identity.toString();
            properties._tempId = tempId;

            const labelString = labels.map(label => `:${label}`).join('');
            const keys = Object.keys(properties);

            // MERGE para evitar duplicação
            const cypher = `
        MERGE (n${labelString} { _tempId: $_tempId })
        SET n += $properties
      `;

            await targetSession.run(cypher, { _tempId: tempId, properties });
            createdNodes++;

            if (createdNodes % 1000 === 0 || createdNodes === totalNodes) {
                console.log(
                    `✅ Nós migrados até agora: ${createdNodes}/${totalNodes}`
                );
            }
        }

        console.log('✅ Migração de nós concluída.');
        console.log('🔗 Iniciando migração de relacionamentos...');

        const relsResult = await sourceSession.run(`
      MATCH (a)-[r]->(b)
      RETURN r, id(a) AS aId, id(b) AS bId
    `);

        const totalRels = relsResult.records.length;
        console.log(`📦 Total de relacionamentos encontrados: ${totalRels}`);

        let createdRels = 0;
        for (const [i, record] of relsResult.records.entries()) {
            const rel = record.get('r');
            const aId = record.get('aId').toString();
            const bId = record.get('bId').toString();
            const type = rel.type;
            const props = rel.properties;

            const propStr =
                Object.keys(props).length > 0
                    ? 'ON CREATE SET r += $props'
                    : '';

            const cypher = `
        MATCH (a {_tempId: $aId}), (b {_tempId: $bId})
        MERGE (a)-[r:${type}]->(b)
        ${propStr}
      `;

            await targetSession.run(cypher, { aId, bId, props });
            createdRels++;

            if (createdRels % 1000 === 0 || createdRels === totalRels) {
                console.log(
                    `🔗 Relacionamentos migrados: ${createdRels}/${totalRels}`
                );
            }
        }

        console.log('🧹 Limpando campo _tempId...');
        await targetSession.run(`MATCH (n) REMOVE n._tempId`);

        console.log('✅ Migração finalizada com sucesso!');
    } catch (err) {
        console.error('❌ Erro durante a migração:', err);
    } finally {
        await sourceSession.close();
        await targetSession.close();
        await sourceDriver.close();
        await targetDriver.close();
    }
}

migrate();
