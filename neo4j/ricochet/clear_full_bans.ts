import { driver } from '../seeds/neo4jClient';

function envStr(name: string, def: string): string {
    const v = process.env[name];
    return v ?? def;
}
function num(v: any): number {
    if (v == null) return 0;
    if (typeof v.toNumber === 'function') return v.toNumber();
    if (typeof v === 'object' && v.low !== undefined) return v.low as number;
    const n = Number(v);
    return Number.isNaN(n) ? 0 : n;
}

const POLICY = envStr('RICOCHET_POLICY', 'ricochet');

const COUNT_RICOCHET = `
MATCH (p:Player)-[b:BANNED {policy:$policy}]->(:Ban)
RETURN count(b) AS rels, count(DISTINCT p) AS players
`;

const DELETE_RELS = `
MATCH (p:Player)-[b:BANNED {policy:$policy}]->(ban:Ban)
WITH b, ban
DELETE b
RETURN count(*) AS deletedRels
`;

// ✅ Neo4j 5: usar EXISTS { MATCH ... } para checar padrão no WHERE
const DELETE_ORPHAN_BANS = `
MATCH (ban:Ban)
WHERE NOT EXISTS { MATCH (:Player)-[:BANNED]->(ban) }
WITH collect(ban) AS bans
FOREACH (x IN bans | DETACH DELETE x)
RETURN size(bans) AS deletedBanNodes
`;

async function main() {
    const session = driver.session();
    try {
        console.log(
            '🧹 Ricochet wipe — removendo bans/shadowbans criados pelo Ricochet'
        );
        console.log('⚙️  policy =', POLICY);

        // Prévia
        const pre = await session.run(COUNT_RICOCHET, { policy: POLICY });
        const preRels = num(pre.records[0]?.get('rels'));
        const prePlayers = num(pre.records[0]?.get('players'));
        console.log(
            `▶️  Encontrados: ${preRels} relações :BANNED (Ricochet) em ${prePlayers} jogadores`
        );

        if (preRels === 0) {
            console.log('ℹ️  Nada para apagar.');
            return;
        }

        // Apaga relações Ricochet
        const delRel = await session.run(DELETE_RELS, { policy: POLICY });
        const deletedRels = num(delRel.records[0]?.get('deletedRels'));
        console.log(`✔️  Relações :BANNED deletadas: ${deletedRels}`);

        // Remove nós :Ban órfãos
        const delBan = await session.run(DELETE_ORPHAN_BANS, {});
        const deletedBanNodes = num(delBan.records[0]?.get('deletedBanNodes'));
        console.log(`✔️  Nós :Ban órfãos removidos: ${deletedBanNodes}`);

        // Pós-checagem
        const pos = await session.run(COUNT_RICOCHET, { policy: POLICY });
        const posRels = num(pos.records[0]?.get('rels'));
        const posPlayers = num(pos.records[0]?.get('players'));
        console.log(
            `✅ Concluído. Restantes (Ricochet): ${posRels} relações em ${posPlayers} jogadores.`
        );
    } catch (err) {
        console.error('❌ Erro no wipe:', err);
        process.exitCode = 1;
    } finally {
        await driver.close();
    }
}

if (require.main === module) {
    main().catch(() => process.exit(1));
}

export {};
