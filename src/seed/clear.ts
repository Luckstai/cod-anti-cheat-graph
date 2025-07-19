import neo4j from 'neo4j-driver';
import * as dotenv from 'dotenv';
dotenv.config();

const driver = neo4j.driver(
    process.env.NEO4J_URI!,
    neo4j.auth.basic(process.env.NEO4J_USER!, process.env.NEO4J_PASSWORD!)
);

const session = driver.session();

async function clearDatabase() {
    console.log('🧨 Clearing Neo4j database...');

    const start = Date.now();

    await session.executeWrite(tx => tx.run('MATCH (n) DETACH DELETE n'));

    const end = Date.now();
    const duration = ((end - start) / 1000).toFixed(2);
    console.log(`🧹 Database successfully cleared in ${duration}s`);

    await session.close();
    await driver.close();
}

clearDatabase().catch(console.error);
