import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

async function debugInfluenceGraph(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🔍 Debugando Influence Graph...\n');

        const session = driver.session();

        // 1. Verificar se há players
        console.log('1️⃣ Verificando Players...');
        const playersResult = await session.run(
            'MATCH (p:Player) RETURN count(p) AS totalPlayers'
        );
        const totalPlayers = playersResult.records[0].get('totalPlayers');
        console.log(`   Players encontrados: ${totalPlayers}`);

        // 2. Verificar relacionamentos PLAYED_IN
        console.log('\n2️⃣ Verificando PLAYED_IN...');
        const playedInResult = await session.run(
            'MATCH ()-[r:PLAYED_IN]-() RETURN count(r) AS totalPlayedIn'
        );
        const totalPlayedIn = playedInResult.records[0].get('totalPlayedIn');
        console.log(`   Relacionamentos PLAYED_IN: ${totalPlayedIn}`);

        // 3. Verificar relacionamentos PLAYER_RELATIONSHIP
        console.log('\n3️⃣ Verificando PLAYER_RELATIONSHIP...');
        const playerRelResult = await session.run(
            'MATCH ()-[r:PLAYER_RELATIONSHIP]-() RETURN count(r) AS totalPlayerRel'
        );
        const totalPlayerRel = playerRelResult.records[0].get('totalPlayerRel');
        console.log(
            `   Relacionamentos PLAYER_RELATIONSHIP: ${totalPlayerRel}`
        );

        // 4. Verificar relacionamentos REPORTED
        console.log('\n4️⃣ Verificando REPORTED...');
        const reportedResult = await session.run(
            'MATCH ()-[r:REPORTED]-() RETURN count(r) AS totalReported'
        );
        const totalReported = reportedResult.records[0].get('totalReported');
        console.log(`   Relacionamentos REPORTED: ${totalReported}`);

        // 5. Verificar propriedade strength em PLAYED_IN
        console.log('\n5️⃣ Verificando strength em PLAYED_IN...');
        const strengthPlayedInResult = await session.run(
            'MATCH ()-[r:PLAYED_IN]-() WHERE r.strength IS NOT NULL RETURN count(r) AS withStrength'
        );
        const withStrengthPlayedIn =
            strengthPlayedInResult.records[0].get('withStrength');
        console.log(
            `   PLAYED_IN com strength: ${withStrengthPlayedIn}/${totalPlayedIn}`
        );

        // 6. Verificar propriedade strength em PLAYER_RELATIONSHIP
        console.log('\n6️⃣ Verificando strength em PLAYER_RELATIONSHIP...');
        const strengthPlayerRelResult = await session.run(
            'MATCH ()-[r:PLAYER_RELATIONSHIP]-() WHERE r.strength IS NOT NULL RETURN count(r) AS withStrength'
        );
        const withStrengthPlayerRel =
            strengthPlayerRelResult.records[0].get('withStrength');
        console.log(
            `   PLAYER_RELATIONSHIP com strength: ${withStrengthPlayerRel}/${totalPlayerRel}`
        );

        // 7. Verificar propriedade strength em REPORTED
        console.log('\n7️⃣ Verificando strength em REPORTED...');
        const strengthReportedResult = await session.run(
            'MATCH ()-[r:REPORTED]-() WHERE r.strength IS NOT NULL RETURN count(r) AS withStrength'
        );
        const withStrengthReported =
            strengthReportedResult.records[0].get('withStrength');
        console.log(
            `   REPORTED com strength: ${withStrengthReported}/${totalReported}`
        );

        // 8. Verificar se a projeção existe
        console.log('\n8️⃣ Verificando projeção...');
        const projectionResult = await session.run(
            'CALL gds.graph.list() YIELD graphName, nodeCount, relationshipCount WHERE graphName = "influenceGraph" RETURN graphName, nodeCount, relationshipCount'
        );
        if (projectionResult.records.length > 0) {
            const record = projectionResult.records[0];
            console.log(`   Projeção encontrada: ${record.get('graphName')}`);
            console.log(`   Nós: ${record.get('nodeCount')}`);
            console.log(
                `   Relacionamentos: ${record.get('relationshipCount')}`
            );
        } else {
            console.log('   ❌ Projeção influenceGraph não encontrada!');
        }

        // 9. Verificar se PageRank foi executado
        console.log('\n9️⃣ Verificando PageRank...');
        const pagerankResult = await session.run(
            'MATCH (p:Player) WHERE p.influencePagerank IS NOT NULL RETURN count(p) AS withPageRank'
        );
        const withPageRank = pagerankResult.records[0].get('withPageRank');
        console.log(
            `   Players com influencePagerank: ${withPageRank}/${totalPlayers}`
        );

        // 10. Mostrar alguns valores de strength
        console.log('\n🔟 Exemplos de valores strength...');
        const strengthExamples = await session.run(
            'MATCH ()-[r:PLAYER_RELATIONSHIP]-() WHERE r.strength IS NOT NULL RETURN r.strength LIMIT 5'
        );
        strengthExamples.records.forEach((record: any, index: number) => {
            console.log(`   Exemplo ${index + 1}: ${record.get('r.strength')}`);
        });

        await session.close();

        // Resumo
        console.log('\n📊 RESUMO:');
        console.log(`   Players: ${totalPlayers}`);
        console.log(
            `   PLAYED_IN: ${totalPlayedIn} (com strength: ${withStrengthPlayedIn})`
        );
        console.log(
            `   PLAYER_RELATIONSHIP: ${totalPlayerRel} (com strength: ${withStrengthPlayerRel})`
        );
        console.log(
            `   REPORTED: ${totalReported} (com strength: ${withStrengthReported})`
        );
        console.log(
            `   PageRank executado: ${withPageRank > 0 ? '✅ SIM' : '❌ NÃO'}`
        );
    } catch (error) {
        console.error('💥 Erro durante debug:', error);
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    debugInfluenceGraph();
}

export { debugInfluenceGraph };
