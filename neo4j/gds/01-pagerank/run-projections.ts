import neo4j, { Driver, Session, Record } from 'neo4j-driver';
import * as dotenv from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

dotenv.config();

const uri: string = process.env.NEO4J_URI || 'bolt://localhost:7687';
const user: string = process.env.NEO4J_USER || 'neo4j';
const password: string = process.env.NEO4J_PASSWORD || 'password';

interface QueryResult {
    records: Record[];
    summary: any;
}

async function runQuery(
    driver: Driver,
    query: string,
    description: string
): Promise<QueryResult> {
    const session: Session = driver.session();
    try {
        console.log(`\n🔍 ${description}`);
        const result: QueryResult = await session.run(query);

        if (result.records.length > 0) {
            console.log('✅ Resultado:');
            result.records.forEach((record: Record, index: number) => {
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

async function runProjections(): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log('🚀 Executando Projeções do PageRank...');

        const baseDir = __dirname;

        // Executar projeção do influence-graph
        const influenceGraphPath = path.join(
            baseDir,
            'influence-graph',
            'projection.cypher'
        );
        await executeCypherFile(
            driver,
            influenceGraphPath,
            'Projeção Influence Graph'
        );

        // Executar projeção do player-graph
        const playerGraphPath = path.join(
            baseDir,
            'player-graph',
            'projection.cypher'
        );
        await executeCypherFile(
            driver,
            playerGraphPath,
            'Projeção Player Graph'
        );

        // Verificar projeções criadas
        await runQuery(
            driver,
            `CALL gds.graph.list() YIELD graphName, nodeCount, relationshipCount RETURN graphName, nodeCount, relationshipCount`,
            'Verificando projeções criadas'
        );

        console.log('\n🎉 Todas as projeções foram executadas com sucesso!');
    } catch (error) {
        console.error(
            '💥 Erro durante execução:',
            error instanceof Error ? error.message : 'Erro desconhecido'
        );
    } finally {
        await driver.close();
    }
}

// Função para executar um arquivo específico
async function runSpecificFile(filePath: string): Promise<void> {
    const driver: Driver = neo4j.driver(uri, neo4j.auth.basic(user, password));

    try {
        console.log(`🚀 Executando arquivo específico: ${filePath}`);

        await executeCypherFile(driver, filePath, 'Execução específica');

        console.log('\n🎉 Arquivo executado com sucesso!');
    } catch (error) {
        console.error(
            '💥 Erro durante execução:',
            error instanceof Error ? error.message : 'Erro desconhecido'
        );
    } finally {
        await driver.close();
    }
}

// Executar baseado nos argumentos da linha de comando
if (require.main === module) {
    const args = process.argv.slice(2);

    if (args.length > 0) {
        // Executar arquivo específico
        const filePath = args[0];
        runSpecificFile(filePath);
    } else {
        // Executar todas as projeções
        runProjections();
    }
}

export { runProjections, runSpecificFile, executeCypherFile };
