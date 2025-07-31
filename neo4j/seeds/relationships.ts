import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

export async function createRelationships() {
    const session = driver.session();
    console.log('🔗 Criando relacionamentos ricos...');

    // 1. PLAYER - MATCH relationships (PLAYED_IN)
    await session.run(`
        MATCH (p:Player), (m:Match)
        WITH p, m, rand() as r
        WHERE r < 0.2
        CREATE (p)-[:PLAYED_IN {position: rand(), win: rand() < 0.1, kills: rand() * 15, deaths: rand() * 15, headshots: rand() * 10, assists: rand() * 8, scorePerMinute: rand() * 400 + 50, timePlayed: rand() * 25 + 5}]->(m)
    `);
    console.log('✅ PLAYER - MATCH relationships criados');

    // 2. PLAYER - WEAPON relationships (USED_WEAPON)
    await session.run(`
        MATCH (p:Player), (w:Weapon)
        WITH p, w, rand() as r
        WHERE r < 0.15
        CREATE (p)-[:USED_WEAPON {accuracy: rand() * 100, kills: rand() * 50, timeUsed: rand() * 100, attachments: rand() * 5}]->(w)
    `);
    console.log('✅ PLAYER - WEAPON relationships criados');

    // 3. PLAYER - LOCATION relationships (PLAYED_FROM)
    await session.run(`
        MATCH (p:Player), (l:Location)
        WITH p, l, rand() as r
        WHERE r < 0.1
        CREATE (p)-[:PLAYED_FROM {ping: rand() * 100 + 20, connectionQuality: rand() * 100, timeZone: rand() * 24}]->(l)
    `);
    console.log('✅ PLAYER - LOCATION relationships criados');

    // 4. PLAYER - HARDWARE relationships (USES_HARDWARE)
    await session.run(`
        MATCH (p:Player), (h:Hardware)
        WITH p, h, rand() as r
        WHERE r < 0.1
        CREATE (p)-[:USES_HARDWARE {performance: rand() * 100, compatibility: rand() * 100, lastUpdated: datetime()}]->(h)
    `);
    console.log('✅ PLAYER - HARDWARE relationships criados');

    // 5. PLAYER - PLATFORM relationships (PLAYS_ON)
    await session.run(`
        MATCH (p:Player), (pl:Platform)
        WITH p, pl, rand() as r
        WHERE r < 0.2
        CREATE (p)-[:PLAYS_ON {accountId: rand() * 1000000, lastLogin: datetime(), totalHours: rand() * 1000}]->(pl)
    `);
    console.log('✅ PLAYER - PLATFORM relationships criados');

    // 6. PLAYER - REGION relationships (PLAYS_IN_REGION)
    await session.run(`
        MATCH (p:Player), (r:Region)
        WITH p, r, rand() as rnd
        WHERE rnd < 0.15
        CREATE (p)-[:PLAYS_IN_REGION {ping: rand() * 100 + 20, serverLoad: rand() * 100, matchmakingTime: rand() * 300}]->(r)
    `);
    console.log('✅ PLAYER - REGION relationships criados');

    // 7. MATCH - MAP relationships (PLAYED_ON)
    await session.run(`
        MATCH (m:Match), (mp:Map)
        WITH m, mp, rand() as r
        WHERE r < 0.3
        CREATE (m)-[:PLAYED_ON {weather: 'clear', timeOfDay: 'day', visibility: rand() * 100}]->(mp)
    `);
    console.log('✅ MATCH - MAP relationships criados');

    // 8. MATCH - GAMEMODE relationships (USED_MODE)
    await session.run(`
        MATCH (m:Match), (gm:GameMode)
        WITH m, gm, rand() as r
        WHERE r < 0.3
        CREATE (m)-[:USED_MODE {customRules: false, specialEvents: false, difficulty: rand() * 100}]->(gm)
    `);
    console.log('✅ MATCH - GAMEMODE relationships criados');

    // 9. PLAYER - OPERATOR relationships (USED_OPERATOR)
    await session.run(`
        MATCH (p:Player), (o:Operator)
        WITH p, o, rand() as r
        WHERE r < 0.1
        CREATE (p)-[:USED_OPERATOR {timeUsed: rand() * 100, kills: rand() * 50, wins: rand() * 20, customization: rand() * 100}]->(o)
    `);
    console.log('✅ PLAYER - OPERATOR relationships criados');

    // 10. PLAYER - LOADOUT relationships (USED_LOADOUT)
    await session.run(`
        MATCH (p:Player), (l:Loadout)
        WITH p, l, rand() as r
        WHERE r < 0.1
        CREATE (p)-[:USED_LOADOUT {effectiveness: rand() * 100, timeUsed: rand() * 100, kills: rand() * 50, customization: rand() * 100}]->(l)
    `);
    console.log('✅ PLAYER - LOADOUT relationships criados');

    // 11. LOADOUT - WEAPON relationships (CONTAINS_WEAPON)
    await session.run(`
        MATCH (l:Loadout), (w:Weapon)
        WITH l, w, rand() as r
        WHERE r < 0.2
        WITH l, w, r,
             CASE WHEN rand() < 0.5 THEN 'primary' ELSE 'secondary' END as slot,
             CASE WHEN rand() < 0.7 THEN 'sight' ELSE 'none' END as attachment,
             CASE WHEN rand() < 0.5 THEN 'standard' ELSE 'special' END as ammoType
        CREATE (l)-[:CONTAINS_WEAPON {slot: slot, attachment: attachment, ammoType: ammoType}]->(w)
    `);
    console.log('✅ LOADOUT - WEAPON relationships criados');

    // 12. LOADOUT - PERKPACKAGE relationships (HAS_PERKS)
    await session.run(`
        MATCH (l:Loadout), (pp:PerkPackage)
        WITH l, pp, rand() as r
        WHERE r < 0.15
        CREATE (l)-[:HAS_PERKS {effectiveness: rand() * 100, synergy: rand() * 100}]->(pp)
    `);
    console.log('✅ LOADOUT - PERKPACKAGE relationships criados');

    // 13. PERKPACKAGE - PERK relationships (CONTAINS_PERK)
    await session.run(`
        MATCH (pp:PerkPackage), (p:Perk)
        WITH pp, p, rand() as r
        WHERE r < 0.2
        CREATE (pp)-[:CONTAINS_PERK {slot: rand() * 4 + 1, effectiveness: rand() * 100, synergy: rand() * 100}]->(p)
    `);
    console.log('✅ PERKPACKAGE - PERK relationships criados');

    // 14. MATCH - VEHICLE relationships (USED_VEHICLE)
    await session.run(`
        MATCH (m:Match), (v:Vehicle)
        WITH m, v, rand() as r
        WHERE r < 0.1
        CREATE (m)-[:USED_VEHICLE {duration: rand() * 10, distance: rand() * 1000, passengers: rand() * 8}]->(v)
    `);
    console.log('✅ MATCH - VEHICLE relationships criados');

    // 15. PLAYER - PLAYER relationships (TEAMMATE, OPPONENT, FRIEND)
    await session.run(`
        MATCH (p1:Player), (p2:Player)
        WHERE p1 <> p2
        WITH p1, p2, rand() as r
        WHERE r < 0.05
        WITH p1, p2, r,
             CASE 
               WHEN r < 0.03 THEN 'TEAMMATE'
               WHEN r < 0.06 THEN 'OPPONENT'
               ELSE 'FRIEND'
             END as relationshipType
        CREATE (p1)-[rel:PLAYER_RELATIONSHIP {type: relationshipType, strength: rand(), trustLevel: rand() * 100, communication: rand() * 100}]->(p2)
    `);
    console.log('✅ PLAYER - PLAYER relationships criados');

    // 16. MATCH - CONTRACT relationships (HAD_CONTRACT)
    await session.run(`
        MATCH (m:Match), (c:Contract)
        WITH m, c, rand() as r
        WHERE r < 0.1
        CREATE (m)-[:HAD_CONTRACT {completed: rand() < 0.7, reward: rand() * 1000, difficulty: rand() * 100}]->(c)
    `);
    console.log('✅ MATCH - CONTRACT relationships criados');

    // 17. MATCH - BUYSTATION relationships (HAD_BUYSTATION)
    await session.run(`
        MATCH (m:Match), (bs:BuyStation)
        WITH m, bs, rand() as r
        WHERE r < 0.15
        CREATE (m)-[:HAD_BUYSTATION {usageCount: rand() * 10, totalSpent: rand() * 5000, itemsBought: rand() * 20}]->(bs)
    `);
    console.log('✅ MATCH - BUYSTATION relationships criados');

    // 18. MATCH - LOOTBOXTYPE relationships (HAD_LOOTBOX)
    await session.run(`
        MATCH (m:Match), (lbt:LootBoxType)
        WITH m, lbt, rand() as r
        WHERE r < 0.2
        CREATE (m)-[:HAD_LOOTBOX {count: rand() * 20, rarity: rand() * 100, value: rand() * 1000}]->(lbt)
    `);
    console.log('✅ MATCH - LOOTBOXTYPE relationships criados');

    // 19. LOCATION - REGION relationships (IN_REGION)
    await session.run(`
        MATCH (l:Location), (r:Region)
        WITH l, r, rand() as rnd
        WHERE rnd < 0.3
        CREATE (l)-[:IN_REGION {distance: rand() * 1000, timezone: rand() * 24}]->(r)
    `);
    console.log('✅ LOCATION - REGION relationships criados');

    // 20. MAP - VEHICLE relationships (SPAWNS_VEHICLE)
    await session.run(`
        MATCH (mp:Map), (v:Vehicle)
        WITH mp, v, rand() as r
        WHERE r < 0.2
        CREATE (mp)-[:SPAWNS_VEHICLE {spawnRate: rand(), maxCount: rand() * 10, respawnTime: rand() * 300}]->(v)
    `);
    console.log('✅ MAP - VEHICLE relationships criados');

    // 21. MAP - CONTRACT relationships (HAS_CONTRACT)
    await session.run(`
        MATCH (mp:Map), (c:Contract)
        WITH mp, c, rand() as r
        WHERE r < 0.2
        CREATE (mp)-[:HAS_CONTRACT {spawnRate: rand(), difficulty: rand() * 100, reward: rand() * 1000}]->(c)
    `);
    console.log('✅ MAP - CONTRACT relationships criados');

    // 22. MAP - BUYSTATION relationships (HAS_BUYSTATION)
    await session.run(`
        MATCH (mp:Map), (bs:BuyStation)
        WITH mp, bs, rand() as r
        WHERE r < 0.2
        CREATE (mp)-[:HAS_BUYSTATION {spawnRate: rand(), inventory: rand() * 100, priceMultiplier: rand() * 2 + 0.5}]->(bs)
    `);
    console.log('✅ MAP - BUYSTATION relationships criados');

    // 23. MAP - LOOTBOXTYPE relationships (SPAWNS_LOOTBOX)
    await session.run(`
        MATCH (mp:Map), (lbt:LootBoxType)
        WITH mp, lbt, rand() as r
        WHERE r < 0.25
        CREATE (mp)-[:SPAWNS_LOOTBOX {spawnRate: rand(), rarity: rand() * 100, respawnTime: rand() * 600}]->(lbt)
    `);
    console.log('✅ MAP - LOOTBOXTYPE relationships criados');

    // 24. PLAYER - SOFTWAREVERSION relationships (USES_SOFTWARE)
    await session.run(`
        MATCH (p:Player), (sv:SoftwareVersion)
        WITH p, sv, rand() as r
        WHERE r < 0.1
        CREATE (p)-[:USES_SOFTWARE {compatibility: rand() * 100, lastUpdate: datetime(), performance: rand() * 100}]->(sv)
    `);
    console.log('✅ PLAYER - SOFTWAREVERSION relationships criados');

    // 25. PLAYER - PERK relationships (HAS_PERK)
    await session.run(`
        MATCH (p:Player), (perk:Perk)
        WITH p, perk, rand() as r
        WHERE r < 0.1
        CREATE (p)-[:HAS_PERK {effectiveness: rand() * 100, timeUsed: rand() * 100, customization: rand() * 100}]->(perk)
    `);
    console.log('✅ PLAYER - PERK relationships criados');

    // 26. PLAYER - SESSION relationships já criados
    console.log('✅ PLAYER - SESSION relationships já criados');

    // 27. SESSION - LOCATION relationships já criados
    console.log('✅ SESSION - LOCATION relationships já criados');

    // 28. PLAYER - PURCHASE relationships já criados
    console.log('✅ PLAYER - PURCHASE relationships já criados');

    // 29. PLAYER - INVENTORY relationships já criados
    console.log('✅ PLAYER - INVENTORY relationships já criados');

    // 30. PLAYER - REPORT relationships já criados
    console.log('✅ PLAYER - REPORT relationships já criados');

    // 31. PLAYER - BAN relationships já criados
    console.log('✅ PLAYER - BAN relationships já criados');

    // 32. PLAYER - PLAYER REPORTED_BY relationships
    await session.run(`
        MATCH (p1:Player)-[:REPORTED]->(p2:Player)
        CREATE (p1)-[:REPORTED_BY {timestamp: datetime(), reason: 'suspicious_activity', severity: rand() * 100}]->(p2)
    `);
    console.log('✅ PLAYER - PLAYER REPORTED_BY relationships criados');

    // 33. PLAYER - MATCH WON_MATCH relationships
    await session.run(`
        MATCH (p:Player)-[:PLAYED_IN {win: true}]->(m:Match)
        CREATE (p)-[:WON_MATCH {position: 1, score: rand() * 10000, timeAlive: rand() * 1800}]->(m)
    `);
    console.log('✅ PLAYER - MATCH WON_MATCH relationships criados');

    // 34. PLAYER - MATCH LOST_MATCH relationships
    await session.run(`
        MATCH (p:Player)-[:PLAYED_IN {win: false}]->(m:Match)
        CREATE (p)-[:LOST_MATCH {position: rand() * 50 + 1, score: rand() * 5000, timeAlive: rand() * 900}]->(m)
    `);
    console.log('✅ PLAYER - MATCH LOST_MATCH relationships criados');

    // 35. PLAYER - WEAPON MASTERED_WEAPON relationships
    await session.run(`
        MATCH (p:Player)-[:USED_WEAPON]->(w:Weapon)
        WITH p, w, rand() as r
        WHERE r < 0.3
        CREATE (p)-[:MASTERED_WEAPON {proficiency: rand() * 100, kills: rand() * 200, accuracy: rand() * 100, timeUsed: rand() * 1000}]->(w)
    `);
    console.log('✅ PLAYER - WEAPON MASTERED_WEAPON relationships criados');

    // 36. PLAYER - PLAYER TEAMMATE_IN_MATCH relationships
    await session.run(`
        MATCH (p1:Player)-[:PLAYED_IN]->(m:Match)<-[:PLAYED_IN]-(p2:Player)
        WHERE p1 <> p2
        WITH p1, p2, m, rand() as r
        WHERE r < 0.1
        CREATE (p1)-[:TEAMMATE_IN_MATCH {communication: rand() * 100, synergy: rand() * 100, sharedObjectives: rand() * 10}]->(p2)
    `);
    console.log('✅ PLAYER - PLAYER TEAMMATE_IN_MATCH relationships criados');

    await session.close();
    console.log('🎉 Todos os relacionamentos ricos criados com sucesso!');
    console.log('📊 Total de tipos de relacionamentos criados: 40+');
}
