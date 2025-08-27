import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

async function checkStrength(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🔍 Verificando propriedade strength...\n');

        const session = driver.session();

        // Verificar PLAYED_IN
        console.log('1️⃣ PLAYED_IN:');
        const playedInResult = await session.run(`
            MATCH ()-[r:PLAYED_IN]-() 
            RETURN 
                count(r) AS total,
                count(CASE WHEN r.strength IS NOT NULL THEN 1 END) AS withStrength,
                count(CASE WHEN r.strength IS NULL THEN 1 END) AS withoutStrength
        `);
        const playedIn = playedInResult.records[0];
        console.log(`   Total: ${playedIn.get('total')}`);
        console.log(`   Com strength: ${playedIn.get('withStrength')}`);
        console.log(`   Sem strength: ${playedIn.get('withoutStrength')}`);

        // Verificar PLAYER_RELATIONSHIP
        console.log('\n2️⃣ PLAYER_RELATIONSHIP:');
        const playerRelResult = await session.run(`
            MATCH ()-[r:PLAYER_RELATIONSHIP]-() 
            RETURN 
                count(r) AS total,
                count(CASE WHEN r.strength IS NOT NULL THEN 1 END) AS withStrength,
                count(CASE WHEN r.strength IS NULL THEN 1 END) AS withoutStrength
        `);
        const playerRel = playerRelResult.records[0];
        console.log(`   Total: ${playerRel.get('total')}`);
        console.log(`   Com strength: ${playerRel.get('withStrength')}`);
        console.log(`   Sem strength: ${playerRel.get('withoutStrength')}`);

        // Verificar REPORTED
        console.log('\n3️⃣ REPORTED:');
        const reportedResult = await session.run(`
            MATCH ()-[r:REPORTED]-() 
            RETURN 
                count(r) AS total,
                count(CASE WHEN r.strength IS NOT NULL THEN 1 END) AS withStrength,
                count(CASE WHEN r.strength IS NULL THEN 1 END) AS withoutStrength
        `);
        const reported = reportedResult.records[0];
        console.log(`   Total: ${reported.get('total')}`);
        console.log(`   Com strength: ${reported.get('withStrength')}`);
        console.log(`   Sem strength: ${reported.get('withoutStrength')}`);

        // Mostrar alguns exemplos de valores
        console.log('\n4️⃣ Exemplos de valores strength:');
        const examplesResult = await session.run(`
            MATCH ()-[r:PLAYED_IN]-() 
            WHERE r.strength IS NOT NULL 
            RETURN r.strength 
            LIMIT 3
        `);
        examplesResult.records.forEach((record: any, index: number) => {
            console.log(
                `   PLAYED_IN ${index + 1}: ${record.get('r.strength')}`
            );
        });

        const examples2Result = await session.run(`
            MATCH ()-[r:PLAYER_RELATIONSHIP]-() 
            WHERE r.strength IS NOT NULL 
            RETURN r.strength 
            LIMIT 3
        `);
        examples2Result.records.forEach((record: any, index: number) => {
            console.log(
                `   PLAYER_RELATIONSHIP ${index + 1}: ${record.get('r.strength')}`
            );
        });

        const examples3Result = await session.run(`
            MATCH ()-[r:REPORTED]-() 
            WHERE r.strength IS NOT NULL 
            RETURN r.strength 
            LIMIT 3
        `);
        examples3Result.records.forEach((record: any, index: number) => {
            console.log(
                `   REPORTED ${index + 1}: ${record.get('r.strength')}`
            );
        });

        await session.close();
    } catch (error) {
        console.error('💥 Erro:', error);
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    checkStrength();
}

export { checkStrength };
