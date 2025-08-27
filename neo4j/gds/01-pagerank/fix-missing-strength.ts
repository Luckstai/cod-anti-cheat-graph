import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

async function fixMissingStrength(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🔧 Corrigindo relacionamentos sem strength...\n');

        const session = driver.session();

        // 1. Adicionar strength aos REPORTED que não têm
        console.log('1️⃣ Corrigindo REPORTED...');
        const reportedResult = await session.run(`
            MATCH ()-[r:REPORTED]-() 
            WHERE r.strength IS NULL
            SET r.strength = rand() * 0.3 + 0.1
            RETURN count(r) AS updated
        `);
        const updatedReported = reportedResult.records[0].get('updated');
        console.log(
            `   ${updatedReported} relacionamentos REPORTED corrigidos`
        );

        // 2. Verificar se ainda há algum sem strength
        console.log(
            '\n2️⃣ Verificando se ainda há relacionamentos sem strength...'
        );
        const checkResult = await session.run(`
            MATCH ()-[r:REPORTED]-() 
            WHERE r.strength IS NULL
            RETURN count(r) AS withoutStrength
        `);
        const withoutStrength = checkResult.records[0].get('withoutStrength');
        console.log(`   REPORTED sem strength: ${withoutStrength}`);

        // 3. Verificar PLAYED_IN
        const playedInResult = await session.run(`
            MATCH ()-[r:PLAYED_IN]-() 
            WHERE r.strength IS NULL
            RETURN count(r) AS withoutStrength
        `);
        const playedInWithout =
            playedInResult.records[0].get('withoutStrength');
        console.log(`   PLAYED_IN sem strength: ${playedInWithout}`);

        // 4. Verificar PLAYER_RELATIONSHIP
        const playerRelResult = await session.run(`
            MATCH ()-[r:PLAYER_RELATIONSHIP]-() 
            WHERE r.strength IS NULL
            RETURN count(r) AS withoutStrength
        `);
        const playerRelWithout =
            playerRelResult.records[0].get('withoutStrength');
        console.log(`   PLAYER_RELATIONSHIP sem strength: ${playerRelWithout}`);

        await session.close();

        if (
            withoutStrength === 0 &&
            playedInWithout === 0 &&
            playerRelWithout === 0
        ) {
            console.log('\n✅ Todos os relacionamentos agora têm strength!');
            console.log(
                '🚀 Agora você pode executar: npm run gds:influence-algorithm'
            );
        } else {
            console.log('\n⚠️ Ainda há relacionamentos sem strength!');
        }
    } catch (error) {
        console.error('💥 Erro:', error);
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    fixMissingStrength();
}

export { fixMissingStrength };
