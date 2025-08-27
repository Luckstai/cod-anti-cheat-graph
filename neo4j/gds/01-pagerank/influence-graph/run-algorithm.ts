import neo4j, { Driver } from 'neo4j-driver';
import * as dotenv from 'dotenv';
import * as fs from 'fs';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

interface QueryResult {
    records: any[];
    summary: any;
}

async function runQuery(
    driver: Driver,
    query: string,
    description: string
): Promise<QueryResult> {
    const session = driver.session();
    try {
        console.log(`\n🔍 ${description}`);
        const result: QueryResult = await session.run(query);

        if (result.records.length > 0) {
            console.log('✅ Resultado:');
            result.records.forEach((record: any, index: number) => {
                const keys: PropertyKey[] = record.keys;
                const values: any[] = keys.map(key => {
                    const value = record.get(key);
                    return typeof value === 'object'
                        ? JSON.stringify(value)
                        : value;
                });
                console.log(
                    `  ${index + 1}. ${keys.join(' | ')}: ${values.join(' | ')}`
                );
            });
        } else {
            console.log('✅ Query executada com sucesso');
        }

        return result;
    } catch (error) {
        console.error(
            `❌ Erro: ${error instanceof Error ? error.message : 'Erro desconhecido'}`
        );
        throw error;
    } finally {
        await session.close();
    }
}

async function executeCypherFile(
    driver: Driver,
    filePath: string,
    description: string
): Promise<void> {
    try {
        console.log(`\n📁 Executando arquivo: ${filePath}`);

        if (!fs.existsSync(filePath)) {
            console.error(`❌ Arquivo não encontrado: ${filePath}`);
            return;
        }

        const cypherContent = fs.readFileSync(filePath, 'utf-8');
        const queries = cypherContent
            .split(';')
            .map(query => query.trim())
            .filter(query => query.length > 0 && !query.startsWith('//'));

        for (let i = 0; i < queries.length; i++) {
            const query = queries[i];
            if (query.trim()) {
                await runQuery(
                    driver,
                    query,
                    `${description} - Query ${i + 1}/${queries.length}`
                );
            }
        }

        console.log(`✅ Arquivo ${filePath} executado com sucesso!`);
    } catch (error) {
        console.error(
            `💥 Erro ao executar ${filePath}:`,
            error instanceof Error ? error.message : 'Erro desconhecido'
        );
        throw error;
    }
}

async function runInfluenceAlgorithm(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🚀 Executando Algoritmo PageRank do Influence Graph...');

        await executeCypherFile(
            driver,
            __dirname + '/algorithm.cypher',
            'Algoritmo PageRank Influence Graph'
        );

        console.log(
            '\n🎉 Algoritmo PageRank do Influence Graph executado com sucesso!'
        );
    } catch (error) {
        console.error(
            '💥 Erro durante execução:',
            error instanceof Error ? error.message : 'Erro desconhecido'
        );
    } finally {
        await driver.close();
    }
}

// Executar se chamado diretamente
if (require.main === module) {
    runInfluenceAlgorithm();
}

export { runInfluenceAlgorithm };
