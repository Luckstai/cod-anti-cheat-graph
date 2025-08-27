import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

async function quickTest(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🧪 Teste Rápido do Influence Graph...\n');

        const session = driver.session();

        // 1. Teste básico de conexão
        console.log('1️⃣ Testando conexão...');
        const connectionTest = await session.run('RETURN "OK" as status');
        console.log(
            `   ✅ Conexão: ${connectionTest.records[0].get('status')}`
        );

        // 2. Verificar dados
        console.log('\n2️⃣ Verificando dados...');
        const dataTest = await session.run(`
            MATCH (p:Player) 
            RETURN count(p) AS players
        `);
        const playerCount = dataTest.records[0].get('players');
        console.log(`   Players: ${playerCount}`);

        if (playerCount === 0) {
            console.log(
                '   ⚠️  Nenhum player encontrado. Execute: npm run seed:neo4j:test'
            );
            return;
        }

        // 3. Verificar projeção
        console.log('\n3️⃣ Verificando projeção...');
        const projectionTest = await session.run(`
            CALL gds.graph.exists('influenceGraph') 
            YIELD exists 
            RETURN exists
        `);
        const projectionExists = projectionTest.records[0].get('exists');
        console.log(
            `   Projeção: ${projectionExists ? '✅ Existe' : '❌ Não existe'}`
        );

        if (!projectionExists) {
            console.log(
                '   ⚠️  Projeção não encontrada. Execute: npm run gds:influence-projection'
            );
            return;
        }

        // 4. Verificar PageRank
        console.log('\n4️⃣ Verificando PageRank...');
        const pagerankTest = await session.run(`
            MATCH (p:Player) 
            WHERE p.influencePagerank IS NOT NULL 
            RETURN count(p) AS withPageRank
        `);
        const withPageRank = pagerankTest.records[0].get('withPageRank');
        console.log(`   Com PageRank: ${withPageRank}/${playerCount}`);

        if (withPageRank === 0) {
            console.log(
                '   ⚠️  PageRank não executado. Execute: npm run gds:influence-algorithm'
            );
            return;
        }

        // 5. Mostrar alguns resultados
        console.log('\n5️⃣ Mostrando resultados...');
        const resultsTest = await session.run(`
            MATCH (p:Player) 
            WHERE p.influencePagerank IS NOT NULL 
            RETURN p.username, p.influencePagerank 
            ORDER BY p.influencePagerank DESC 
            LIMIT 5
        `);

        console.log('   Top 5 Players por Influência:');
        resultsTest.records.forEach((record: any, index: number) => {
            console.log(
                `   ${index + 1}. ${record.get('p.username')}: ${record.get('p.influencePagerank').toFixed(4)}`
            );
        });

        // 6. Resumo final
        console.log('\n📊 RESUMO DO TESTE:');
        console.log(`   ✅ Conexão: OK`);
        console.log(`   ✅ Players: ${playerCount}`);
        console.log(
            `   ✅ Projeção: ${projectionExists ? 'Criada' : 'Não criada'}`
        );
        console.log(
            `   ✅ PageRank: ${withPageRank > 0 ? 'Executado' : 'Não executado'}`
        );

        if (withPageRank > 0) {
            console.log('\n🎉 Influence Graph está funcionando perfeitamente!');
            console.log(
                '💡 Para análise completa, execute: npm run gds:influence-complete'
            );
        } else {
            console.log('\n⚠️  Alguns passos precisam ser executados.');
            console.log('💡 Execute: npm run gds:influence-complete');
        }

        await session.close();
    } catch (error) {
        console.error('💥 Erro durante teste:', error);
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    quickTest();
}

export { quickTest };
