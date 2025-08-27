import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

export interface MatchSeed {
    id: string;
    startTime: Date;
    endTime: Date;
    durationMinutes: number;
}

export interface MatchSchedule {
    startTime: Date;
    endTime: Date;
    durationMinutes: number;
}

/**
 * Cria partidas a partir de um schedule externo.
 * Use esta função se você já gerou os horários (ex.: no seed principal).
 */
export async function createMatchesFromSchedule(
    schedules: MatchSchedule[]
): Promise<MatchSeed[]> {
    const session = driver.session();
    try {
        const rows: MatchSeed[] = schedules.map(s => ({
            id: faker.string.uuid(),
            startTime: s.startTime,
            endTime: s.endTime,
            durationMinutes: s.durationMinutes
        }));

        const cypher = `
      UNWIND $rows AS row
      CREATE (:Match {
        id: row.id,
        startTime: datetime(row.startTime),
        endTime: datetime(row.endTime),
        durationMinutes: row.durationMinutes
      })
    `;

        await session.run(cypher, {
            rows: rows.map(r => ({
                ...r,
                startTime: r.startTime.toISOString(),
                endTime: r.endTime.toISOString()
            }))
        });

        console.log(`✅ ${rows.length} matches criadas (from schedule)`);
        return rows;
    } finally {
        await session.close();
    }
}

/**
 * Compat: cria partidas “recentes” sozinho (sem schedule externo).
 * Mantém a sua assinatura original (count).
 */
export async function createMatches(count = 100): Promise<MatchSeed[]> {
    const session = driver.session();
    try {
        // gera partidas nos últimos ~30 dias, com durações de 15–40 minutos
        const rows: MatchSeed[] = [];
        for (let i = 0; i < count; i++) {
            const durationMinutes = faker.number.int({ min: 15, max: 40 });
            const start = faker.date.recent({ days: 30 });
            const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

            rows.push({
                id: faker.string.uuid(),
                startTime: start,
                endTime: end,
                durationMinutes
            });
        }

        const cypher = `
      UNWIND $rows AS row
      CREATE (:Match {
        id: row.id,
        startTime: datetime(row.startTime),
        endTime: datetime(row.endTime),
        durationMinutes: row.durationMinutes
      })
    `;

        await session.run(cypher, {
            rows: rows.map(r => ({
                ...r,
                startTime: r.startTime.toISOString(),
                endTime: r.endTime.toISOString()
            }))
        });

        console.log(`✅ ${rows.length} matches criadas (random recent)`);
        return rows;
    } finally {
        await session.close();
    }
}
