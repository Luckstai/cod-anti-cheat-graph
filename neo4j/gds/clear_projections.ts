// neo4j/gds/clear_projections.ts
//
// Limpa **todas** as projeções de grafo do GDS que estiverem carregadas em memória.
// - Não remove nenhum dado escrito nos nós/relacionamentos (writeProperty), apenas
//   as projeções in-memory.
// Execução sugerida:
//   pnpm ts-node -r tsconfig-paths/register -r dotenv/config neo4j/gds/clear_projections.ts

import { driver } from '../neo4jClient';

async function listAllGraphs(): Promise<string[]> {
    const session = driver.session();
    try {
        const res = await session.run(
            `CALL gds.graph.list() YIELD graphName
       RETURN graphName
       ORDER BY graphName`
        );
        return res.records.map(r => r.get('graphName') as string);
    } finally {
        await session.close();
    }
}

async function dropGraph(name: string) {
    const session = driver.session();
    try {
        const res = await session.run(
            `CALL gds.graph.drop($name) YIELD graphName
       RETURN graphName`,
            { name }
        );
        const dropped = res.records[0]?.get('graphName');
        console.log(`   ✓ drop '${dropped}'`);
    } catch (err: any) {
        console.error(`   ✗ erro ao dropar '${name}': ${err?.message || err}`);
        throw err;
    } finally {
        await session.close();
    }
}

async function dropAllProjections() {
    console.log('🧹 Limpando todas as projeções GDS em memória...');
    try {
        const graphs = await listAllGraphs();

        if (!graphs.length) {
            console.log('   (nenhuma projeção encontrada — nada a fazer)');
            return;
        }

        console.log('📋 Projeções encontradas:');
        graphs.forEach(g => console.log(`   • ${g}`));

        for (const g of graphs) {
            await dropGraph(g);
        }

        // Sanity: listar novamente
        const remaining = await listAllGraphs();
        if (!remaining.length) {
            console.log('✅ Todas as projeções foram removidas.');
        } else {
            console.log('⚠️  Ainda restam projeções:');
            remaining.forEach(g => console.log(`   • ${g}`));
        }
    } catch (e) {
        console.error('❌ Falha ao limpar projeções:', e);
        throw e;
    }
}

async function main() {
    try {
        await dropAllProjections();
        process.exit(0);
    } catch {
        process.exit(1);
    } finally {
        await driver.close();
    }
}

if (require.main === module) {
    main();
}
