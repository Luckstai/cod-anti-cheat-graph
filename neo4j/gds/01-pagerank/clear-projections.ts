import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

async function clearAllProjections(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🧹 Limpando todas as projeções do GDS...');

        // Listar todas as projeções existentes
        const session = driver.session();
        const result = await session.run(
            'CALL gds.graph.list() YIELD graphName RETURN graphName'
        );

        if (result.records.length > 0) {
            console.log('📋 Projeções encontradas:');
            result.records.forEach((record: any) => {
                console.log(`  - ${record.get('graphName')}`);
            });

            // Apagar cada projeção
            for (const record of result.records) {
                const graphName = record.get('graphName');
                console.log(`🗑️  Apagando projeção: ${graphName}`);
                await session.run(`CALL gds.graph.drop("${graphName}")`);
            }

            console.log('✅ Todas as projeções foram apagadas!');
        } else {
            console.log('ℹ️  Nenhuma projeção encontrada.');
        }

        await session.close();
    } catch (error) {
        console.error('💥 Erro ao limpar projeções:', error);
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    clearAllProjections();
}

export { clearAllProjections };
