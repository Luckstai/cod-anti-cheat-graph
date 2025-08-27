import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

async function debugInfluenceAlgorithm(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🔍 Debugando Algoritmo Influence Graph...\n');

        const session = driver.session();

        // 1. Verificar dados existentes
        console.log('1️⃣ Verificando dados existentes...');
        const dataCheck = await session.run(`
            MATCH (p:Player)
            OPTIONAL MATCH (p)-[r1:PLAYER_RELATIONSHIP]-(p2:Player)
            OPTIONAL MATCH (p)-[r2:REPORTED]->(p3:Player)
            OPTIONAL MATCH (p)-[r3:PLAYED_IN]->(m:Match)
            RETURN 
                count(DISTINCT p) AS totalPlayers,
                count(DISTINCT r1) AS totalRelationships,
                count(DISTINCT r2) AS totalReports,
                count(DISTINCT r3) AS totalMatches
        `);

        const data = dataCheck.records[0];
        console.log(`   Players: ${data.get('totalPlayers')}`);
        console.log(`   Relacionamentos: ${data.get('totalRelationships')}`);
        console.log(`   Reports: ${data.get('totalReports')}`);
        console.log(`   Matches: ${data.get('totalMatches')}`);

        // 2. Verificar se a projeção existe
        console.log('\n2️⃣ Verificando projeção...');
        const projectionCheck = await session.run(`
            CALL gds.graph.exists('influenceGraph') 
            YIELD exists, graphName
            RETURN exists, graphName
        `);

        const projectionExists = projectionCheck.records[0].get('exists');
        console.log(
            `   Projeção existe: ${projectionExists ? '✅ SIM' : '❌ NÃO'}`
        );

        if (projectionExists) {
            const graphInfo = await session.run(`
                CALL gds.graph.list() 
                YIELD graphName, nodeCount, relationshipCount, schema
                WHERE graphName = 'influenceGraph'
                RETURN graphName, nodeCount, relationshipCount, schema
            `);

            if (graphInfo.records.length > 0) {
                const info = graphInfo.records[0];
                console.log(`   Nome: ${info.get('graphName')}`);
                console.log(`   Nós: ${info.get('nodeCount')}`);
                console.log(
                    `   Relacionamentos: ${info.get('relationshipCount')}`
                );
                console.log(
                    `   Schema: ${JSON.stringify(info.get('schema'), null, 2)}`
                );
            }
        }

        // 3. Verificar propriedades dos relacionamentos
        console.log('\n3️⃣ Verificando propriedades dos relacionamentos...');
        const relProps = await session.run(`
            MATCH ()-[r:PLAYER_RELATIONSHIP]-()
            RETURN 
                count(r) AS total,
                count(CASE WHEN r.strength IS NOT NULL THEN 1 END) AS withStrength,
                count(CASE WHEN r.type IS NOT NULL THEN 1 END) AS withType
        `);

        const relData = relProps.records[0];
        console.log(`   PLAYER_RELATIONSHIP: ${relData.get('total')}`);
        console.log(`   Com strength: ${relData.get('withStrength')}`);
        console.log(`   Com type: ${relData.get('withType')}`);

        // 4. Verificar se PageRank foi executado
        console.log('\n4️⃣ Verificando PageRank...');
        const pagerankCheck = await session.run(`
            MATCH (p:Player)
            RETURN 
                count(p) AS totalPlayers,
                count(CASE WHEN p.influencePagerank IS NOT NULL THEN 1 END) AS withPageRank,
                count(CASE WHEN p.pagerank IS NOT NULL THEN 1 END) AS withRegularPageRank
        `);

        const pagerankData = pagerankCheck.records[0];
        console.log(`   Total players: ${pagerankData.get('totalPlayers')}`);
        console.log(
            `   Com influencePagerank: ${pagerankData.get('withPageRank')}`
        );
        console.log(
            `   Com pagerank regular: ${pagerankData.get('withRegularPageRank')}`
        );

        // 5. Tentar executar PageRank com debug
        if (projectionExists && pagerankData.get('withPageRank') === 0) {
            console.log('\n5️⃣ Tentando executar PageRank com debug...');

            try {
                const pagerankResult = await session.run(`
                    CALL gds.pageRank.stream('influenceGraph', {
                        maxIterations: 20,
                        dampingFactor: 0.85,
                        relationshipWeightProperty: 'strength'
                    })
                    YIELD nodeId, score
                    RETURN count(nodeId) AS nodesProcessed, 
                           min(score) AS minScore, 
                           max(score) AS maxScore,
                           avg(score) AS avgScore
                `);

                if (pagerankResult.records.length > 0) {
                    const result = pagerankResult.records[0];
                    console.log(`   ✅ PageRank executado com sucesso!`);
                    console.log(
                        `   Nós processados: ${result.get('nodesProcessed')}`
                    );
                    console.log(`   Score min: ${result.get('minScore')}`);
                    console.log(`   Score max: ${result.get('maxScore')}`);
                    console.log(`   Score médio: ${result.get('avgScore')}`);
                }
            } catch (error) {
                console.log(`   ❌ Erro ao executar PageRank: ${error}`);
            }
        }

        await session.close();

        // Resumo final
        console.log('\n📊 RESUMO FINAL:');
        console.log(
            `   Dados suficientes: ${data.get('totalPlayers') > 0 && data.get('totalRelationships') > 0 ? '✅ SIM' : '❌ NÃO'}`
        );
        console.log(
            `   Projeção criada: ${projectionExists ? '✅ SIM' : '❌ NÃO'}`
        );
        console.log(
            `   PageRank executado: ${pagerankData.get('withPageRank') > 0 ? '✅ SIM' : '❌ NÃO'}`
        );

        if (pagerankData.get('withPageRank') === 0) {
            console.log('\n💡 RECOMENDAÇÕES:');
            if (data.get('totalPlayers') === 0) {
                console.log('   1. Execute primeiro: npm run seed:neo4j:test');
            }
            if (!projectionExists) {
                console.log('   2. Execute: npm run gds:influence-projection');
            }
            if (projectionExists && data.get('totalPlayers') > 0) {
                console.log('   3. Execute: npm run gds:influence-algorithm');
            }
        }
    } catch (error) {
        console.error('💥 Erro durante debug:', error);
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    debugInfluenceAlgorithm();
}

export { debugInfluenceAlgorithm };
