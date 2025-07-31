import { driver } from './neo4jClient';

async function testConnection() {
    const session = driver.session();

    try {
        console.log('🔍 Testando conexão com Neo4j...');

        // Teste básico de conexão
        const result = await session.run('RETURN 1 as test');
        console.log('✅ Conexão com Neo4j estabelecida com sucesso!');

        // Verificar se há dados
        const nodeCount = await session.run(`
      MATCH (n)
      RETURN count(n) as totalNodes
    `);

        const relationshipCount = await session.run(`
      MATCH ()-[r]->()
      RETURN count(r) as totalRelationships
    `);

        console.log(`📊 Estatísticas do grafo:
    - Nós: ${nodeCount.records[0].get('totalNodes').toNumber()}
    - Relacionamentos: ${relationshipCount.records[0].get('totalRelationships').toNumber()}`);

        // Verificar tipos de nós
        const nodeTypes = await session.run(`
      MATCH (n)
      RETURN labels(n) as labels, count(n) as count
      ORDER BY count DESC
    `);

        console.log('\n📋 Tipos de nós encontrados:');
        nodeTypes.records.forEach(record => {
            const labels = record.get('labels');
            const count = record.get('count');
            console.log(`  - ${labels}: ${count.toNumber()}`);
        });

        // Verificar tipos de relacionamentos
        const relationshipTypes = await session.run(`
      MATCH ()-[r]->()
      RETURN type(r) as type, count(r) as count
      ORDER BY count DESC
    `);

        console.log('\n🔗 Tipos de relacionamentos encontrados:');
        relationshipTypes.records.forEach(record => {
            const type = record.get('type');
            const count = record.get('count');
            console.log(`  - ${type}: ${count.toNumber()}`);
        });
    } catch (error) {
        console.error('❌ Erro ao testar conexão:', error);
    } finally {
        await session.close();
        await driver.close();
    }
}

if (require.main === module) {
    testConnection()
        .then(() => {
            console.log('\n✅ Teste concluído!');
            process.exit(0);
        })
        .catch(error => {
            console.error('❌ Erro no teste:', error);
            process.exit(1);
        });
}
