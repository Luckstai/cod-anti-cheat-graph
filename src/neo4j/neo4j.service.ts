import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import neo4j, { Driver, Session, QueryResult, RecordShape } from 'neo4j-driver';

@Injectable()
export class Neo4jService implements OnModuleDestroy {
    private readonly logger = new Logger(Neo4jService.name);
    private readonly driver: Driver;

    constructor() {
        const uri = process.env.NEO4J_URI ?? 'bolt://localhost:7687';
        const user =
            process.env.NEO4J_USER ?? process.env.NEO4J_USERNAME ?? 'neo4j';
        const pass = process.env.NEO4J_PASSWORD ?? 'password';
        this.driver = neo4j.driver(uri, neo4j.auth.basic(user, pass));
    }

    session(mode: 'READ' | 'WRITE' = 'READ'): Session {
        return this.driver.session({
            defaultAccessMode: mode === 'READ' ? 'READ' : 'WRITE'
        });
    }

    async read<T extends RecordShape = RecordShape>(
        query: string,
        params: Record<string, any> = {}
    ): Promise<QueryResult<T>> {
        const session = this.session('READ');
        try {
            return (await session.run(query, params)) as QueryResult<T>;
        } finally {
            await session.close();
        }
    }

    async write<T extends RecordShape = RecordShape>(
        query: string,
        params: Record<string, any> = {}
    ): Promise<QueryResult<T>> {
        const session = this.session('WRITE');
        try {
            return (await session.executeWrite(tx =>
                tx.run(query, params)
            )) as QueryResult<T>;
        } finally {
            await session.close();
        }
    }

    async onModuleDestroy() {
        this.logger.log('Closing Neo4j driver...');
        await this.driver.close();
    }
}
