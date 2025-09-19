import { Inject, Injectable, Logger } from '@nestjs/common';
import type {
    Driver,
    Session,
    QueryResult,
    TransactionConfig
} from 'neo4j-driver';
import { NEO4J_DRIVER } from './neo4j.module';

@Injectable()
export class Neo4jService {
    private readonly logger = new Logger(Neo4jService.name);
    constructor(@Inject(NEO4J_DRIVER) private readonly driver: Driver) {}

    session(mode: 'READ' | 'WRITE' = 'READ'): Session {
        return this.driver.session({
            defaultAccessMode: mode === 'READ' ? 'READ' : 'WRITE'
        });
    }

    async read<T = any>(
        query: string,
        params: Record<string, any> = {}
    ): Promise<QueryResult<T>> {
        const session = this.session('READ');
        try {
            return await session.run(query, params);
        } finally {
            await session.close();
        }
    }

    async write<T = any>(
        query: string,
        params: Record<string, any> = {},
        txConfig?: TransactionConfig
    ): Promise<QueryResult<T>> {
        const session = this.session('WRITE');
        try {
            return await session.executeWrite(
                tx => tx.run(query, params),
                txConfig
            );
        } finally {
            await session.close();
        }
    }

    async close() {
        this.logger.log('Closing Neo4j driver...');
        await this.driver.close();
    }
}
