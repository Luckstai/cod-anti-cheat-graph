import { driver } from './neo4jClient';

async function clearNeo4jDatabase() {
    const session = driver.session();

    try {
        console.log('🧹 Iniciando limpeza da base Neo4j...');

        // Contar antes da limpeza
        const countResult = await session.run(`
            MATCH (n)
            RETURN count(n) as nodeCount
        `);
        const nodeCount = countResult.records[0].get('nodeCount').toNumber();

        const relCountResult = await session.run(`
            MATCH ()-[r]->()
            RETURN count(r) as relCount
        `);
        const relCount = relCountResult.records[0].get('relCount').toNumber();

        console.log('📊 Antes da limpeza:');
        console.log(`   - Nós: ${nodeCount}`);
        console.log(`   - Relacionamentos: ${relCount}`);

        console.log('🗑️ Removendo relacionamentos...');

        // Limpar relacionamentos em lotes
        let deletedRels = 0;
        const batchSize = 10000;

        while (deletedRels < relCount) {
            const deleteResult = await session.run(`
                MATCH ()-[r]->()
                WITH r LIMIT ${batchSize}
                DELETE r
                RETURN count(r) as deleted
            `);

            const deleted = deleteResult.records[0].get('deleted').toNumber();
            deletedRels += deleted;
            console.log(
                `   - Removidos ${deletedRels}/${relCount} relacionamentos`
            );

            if (deleted === 0) break;
        }

        console.log('🗑️ Removendo nós...');

        // Limpar nós em lotes
        let deletedNodes = 0;

        while (deletedNodes < nodeCount) {
            const deleteResult = await session.run(`
                MATCH (n)
                WITH n LIMIT ${batchSize}
                DELETE n
                RETURN count(n) as deleted
            `);

            const deleted = deleteResult.records[0].get('deleted').toNumber();
            deletedNodes += deleted;
            console.log(`   - Removidos ${deletedNodes}/${nodeCount} nós`);

            if (deleted === 0) break;
        }

        // Verificar se tudo foi removido
        const finalCountResult = await session.run(`
            MATCH (n)
            RETURN count(n) as nodeCount
        `);
        const finalNodeCount = finalCountResult.records[0]
            .get('nodeCount')
            .toNumber();

        const finalRelCountResult = await session.run(`
            MATCH ()-[r]->()
            RETURN count(r) as relCount
        `);
        const finalRelCount = finalRelCountResult.records[0]
            .get('relCount')
            .toNumber();

        console.log('✅ Limpeza concluída!');
        console.log('📊 Após a limpeza:');
        console.log(`   - Nós: ${finalNodeCount}`);
        console.log(`   - Relacionamentos: ${finalRelCount}`);
    } catch (error) {
        console.error('❌ Erro ao limpar base Neo4j:', error);
        throw error;
    } finally {
        await session.close();
    }
}

async function main() {
    try {
        await clearNeo4jDatabase();
        console.log('✅ Limpeza da base Neo4j concluída com sucesso!');
        process.exit(0);
    } catch (error) {
        console.error('❌ Erro na limpeza:', error);
        process.exit(1);
    } finally {
        await driver.close();
    }
}

if (require.main === module) {
    main();
}
