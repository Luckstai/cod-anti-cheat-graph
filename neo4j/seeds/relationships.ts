import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

export async function createRelationships() {
    console.log('🔗 Criando relacionamentos ricos...');

    // 1. PLAYER - MATCH relationships (PLAYED_IN) - OTIMIZADO
    await createPlayerMatchRelationships();
    console.log('✅ PLAYER - MATCH relationships criados');

    // 2. PLAYER - WEAPON relationships (USED_WEAPON) - OTIMIZADO
    await createPlayerWeaponRelationships();
    console.log('✅ PLAYER - WEAPON relationships criados');

    // 3. PLAYER - LOCATION relationships (PLAYED_FROM) - OTIMIZADO
    await createPlayerLocationRelationships();
    console.log('✅ PLAYER - LOCATION relationships criados');

    // 4. PLAYER - HARDWARE relationships (USES_HARDWARE) - OTIMIZADO
    await createPlayerHardwareRelationships();
    console.log('✅ PLAYER - HARDWARE relationships criados');

    // 5. PLAYER - PLATFORM relationships (PLAYS_ON) - OTIMIZADO
    await createPlayerPlatformRelationships();
    console.log('✅ PLAYER - PLATFORM relationships criados');

    // 6. PLAYER - REGION relationships (PLAYS_IN_REGION) - OTIMIZADO
    await createPlayerRegionRelationships();
    console.log('✅ PLAYER - REGION relationships criados');

    // 7. MATCH - MAP relationships (PLAYED_ON) - OTIMIZADO
    await createMatchMapRelationships();
    console.log('✅ MATCH - MAP relationships criados');

    // 8. MATCH - GAMEMODE relationships (USED_MODE) - OTIMIZADO
    await createMatchGameModeRelationships();
    console.log('✅ MATCH - GAMEMODE relationships criados');

    // 9. PLAYER - OPERATOR relationships (USED_OPERATOR) - OTIMIZADO
    await createPlayerOperatorRelationships();
    console.log('✅ PLAYER - OPERATOR relationships criados');

    // 10. PLAYER - LOADOUT relationships (USED_LOADOUT) - OTIMIZADO
    await createPlayerLoadoutRelationships();
    console.log('✅ PLAYER - LOADOUT relationships criados');

    // 11. LOADOUT - WEAPON relationships (CONTAINS_WEAPON) - OTIMIZADO
    await createLoadoutWeaponRelationships();
    console.log('✅ LOADOUT - WEAPON relationships criados');

    // 12. LOADOUT - PERKPACKAGE relationships (HAS_PERKS) - OTIMIZADO
    await createLoadoutPerkPackageRelationships();
    console.log('✅ LOADOUT - PERKPACKAGE relationships criados');

    // 13. PERKPACKAGE - PERK relationships (CONTAINS_PERK) - OTIMIZADO
    await createPerkPackagePerkRelationships();
    console.log('✅ PERKPACKAGE - PERK relationships criados');

    // 14. MATCH - VEHICLE relationships (USED_VEHICLE) - OTIMIZADO
    await createMatchVehicleRelationships();
    console.log('✅ MATCH - VEHICLE relationships criados');

    // 15. PLAYER - PLAYER relationships (PLAYER_RELATIONSHIP) - OTIMIZADO
    await createPlayerPlayerRelationships();
    console.log('✅ PLAYER - PLAYER relationships criados');

    // 16. MATCH - CONTRACT relationships (HAD_CONTRACT) - OTIMIZADO
    await createMatchContractRelationships();
    console.log('✅ MATCH - CONTRACT relationships criados');

    // 17. MATCH - BUYSTATION relationships (HAD_BUYSTATION) - OTIMIZADO
    await createMatchBuyStationRelationships();
    console.log('✅ MATCH - BUYSTATION relationships criados');

    // 18. MATCH - LOOTBOXTYPE relationships (HAD_LOOTBOX) - OTIMIZADO
    await createMatchLootBoxRelationships();
    console.log('✅ MATCH - LOOTBOXTYPE relationships criados');

    // 19. LOCATION - REGION relationships (IN_REGION) - OTIMIZADO
    await createLocationRegionRelationships();
    console.log('✅ LOCATION - REGION relationships criados');

    // 20. MAP - VEHICLE relationships (SPAWNS_VEHICLE) - OTIMIZADO
    await createMapVehicleRelationships();
    console.log('✅ MAP - VEHICLE relationships criados');

    // 21. MAP - CONTRACT relationships (HAS_CONTRACT) - OTIMIZADO
    await createMapContractRelationships();
    console.log('✅ MAP - CONTRACT relationships criados');

    // 22. MAP - BUYSTATION relationships (HAS_BUYSTATION) - OTIMIZADO
    await createMapBuyStationRelationships();
    console.log('✅ MAP - BUYSTATION relationships criados');

    // 23. MAP - LOOTBOXTYPE relationships (SPAWNS_LOOTBOX) - OTIMIZADO
    await createMapLootBoxRelationships();
    console.log('✅ MAP - LOOTBOXTYPE relationships criados');

    // 24. PLAYER - SOFTWAREVERSION relationships (USES_SOFTWARE) - OTIMIZADO
    await createPlayerSoftwareRelationships();
    console.log('✅ PLAYER - SOFTWAREVERSION relationships criados');

    // 25. PLAYER - PERK relationships (HAS_PERK) - OTIMIZADO
    await createPlayerPerkRelationships();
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

    // 32. PLAYER - PLAYER REPORTED_BY relationships - OTIMIZADO
    await createReportedByRelationships();
    console.log('✅ PLAYER - PLAYER REPORTED_BY relationships criados');

    // 33. PLAYER - MATCH WON_MATCH relationships - OTIMIZADO
    await createWonMatchRelationships();
    console.log('✅ PLAYER - MATCH WON_MATCH relationships criados');

    // 34. PLAYER - MATCH LOST_MATCH relationships - OTIMIZADO
    await createLostMatchRelationships();
    console.log('✅ PLAYER - MATCH LOST_MATCH relationships criados');

    // 35. PLAYER - WEAPON MASTERED_WEAPON relationships - OTIMIZADO
    await createMasteredWeaponRelationships();
    console.log('✅ PLAYER - WEAPON MASTERED_WEAPON relationships criados');

    console.log('🎉 Todos os relacionamentos ricos criados com sucesso!');
    console.log('📊 Total de tipos de relacionamentos criados: 35+');
}

// Funções otimizadas para criar relacionamentos em lotes menores

async function createPlayerMatchRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (m:Match)
            WITH p, m, rand() as r
            WHERE r < 0.1
            WITH p, m LIMIT 5000
            CREATE (p)-[:PLAYED_IN {
                position: toInteger(rand() * 150 + 1), 
                win: rand() < 0.1, 
                kills: toInteger(rand() * 15), 
                deaths: toInteger(rand() * 15), 
                headshots: toInteger(rand() * 10), 
                assists: toInteger(rand() * 8), 
                scorePerMinute: rand() * 400 + 50, 
                timePlayed: rand() * 25 + 5,
                strength: rand() * 0.5 + 0.5
            }]->(m)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerWeaponRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (w:Weapon)
            WITH p, w, rand() as r
            WHERE r < 0.08
            WITH p, w LIMIT 3000
            CREATE (p)-[:USED_WEAPON {
                accuracy: rand() * 100, 
                kills: toInteger(rand() * 50), 
                timeUsed: toInteger(rand() * 100), 
                attachments: toInteger(rand() * 5)
            }]->(w)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerLocationRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (l:Location)
            WITH p, l, rand() as r
            WHERE r < 0.05
            WITH p, l LIMIT 2000
            CREATE (p)-[:PLAYED_FROM {
                ping: toInteger(rand() * 100 + 20), 
                connectionQuality: rand() * 100, 
                timeZone: toInteger(rand() * 24)
            }]->(l)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerHardwareRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (h:Hardware)
            WITH p, h, rand() as r
            WHERE r < 0.05
            WITH p, h LIMIT 1500
            CREATE (p)-[:USES_HARDWARE {
                performance: rand() * 100, 
                compatibility: rand() * 100, 
                lastUpdated: datetime()
            }]->(h)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerPlatformRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (pl:Platform)
            WITH p, pl, rand() as r
            WHERE r < 0.1
            WITH p, pl LIMIT 2000
            CREATE (p)-[:PLAYS_ON {
                accountId: toInteger(rand() * 1000000), 
                lastLogin: datetime(), 
                totalHours: toInteger(rand() * 1000)
            }]->(pl)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerRegionRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (r:Region)
            WITH p, r, rand() as rnd
            WHERE rnd < 0.08
            WITH p, r LIMIT 1500
            CREATE (p)-[:PLAYS_IN_REGION {
                ping: toInteger(rand() * 100 + 20), 
                serverLoad: rand() * 100, 
                matchmakingTime: toInteger(rand() * 300)
            }]->(r)
        `);
    } finally {
        await session.close();
    }
}

async function createMatchMapRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (m:Match), (mp:Map)
            WITH m, mp, rand() as r
            WHERE r < 0.15
            WITH m, mp LIMIT 1000
            CREATE (m)-[:PLAYED_ON {
                weather: 'clear', 
                timeOfDay: 'day', 
                visibility: rand() * 100
            }]->(mp)
        `);
    } finally {
        await session.close();
    }
}

async function createMatchGameModeRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (m:Match), (gm:GameMode)
            WITH m, gm, rand() as r
            WHERE r < 0.15
            WITH m, gm LIMIT 1000
            CREATE (m)-[:USED_MODE {
                customRules: false, 
                specialEvents: false, 
                difficulty: rand() * 100
            }]->(gm)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerOperatorRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (o:Operator)
            WITH p, o, rand() as r
            WHERE r < 0.05
            WITH p, o LIMIT 1500
            CREATE (p)-[:USED_OPERATOR {
                timeUsed: toInteger(rand() * 100), 
                kills: toInteger(rand() * 50), 
                wins: toInteger(rand() * 20), 
                customization: rand() * 100
            }]->(o)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerLoadoutRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (l:Loadout)
            WITH p, l, rand() as r
            WHERE r < 0.05
            WITH p, l LIMIT 1500
            CREATE (p)-[:USED_LOADOUT {
                effectiveness: rand() * 100, 
                timeUsed: toInteger(rand() * 100), 
                kills: toInteger(rand() * 50), 
                customization: rand() * 100
            }]->(l)
        `);
    } finally {
        await session.close();
    }
}

async function createLoadoutWeaponRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (l:Loadout), (w:Weapon)
            WITH l, w, rand() as r
            WHERE r < 0.1
            WITH l, w LIMIT 500
            CREATE (l)-[:CONTAINS_WEAPON {
                slot: toInteger(rand() * 2 + 1), 
                attachments: toInteger(rand() * 5), 
                customization: rand() * 100
            }]->(w)
        `);
    } finally {
        await session.close();
    }
}

async function createLoadoutPerkPackageRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (l:Loadout), (pp:PerkPackage)
            WITH l, pp, rand() as r
            WHERE r < 0.1
            WITH l, pp LIMIT 300
            CREATE (l)-[:HAS_PERKS {
                effectiveness: rand() * 100, 
                synergy: rand() * 100, 
                customization: rand() * 100
            }]->(pp)
        `);
    } finally {
        await session.close();
    }
}

async function createPerkPackagePerkRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (pp:PerkPackage), (perk:Perk)
            WITH pp, perk, rand() as r
            WHERE r < 0.1
            WITH pp, perk LIMIT 200
            CREATE (pp)-[:CONTAINS_PERK {
                slot: toInteger(rand() * 4 + 1), 
                effectiveness: rand() * 100, 
                synergy: rand() * 100
            }]->(perk)
        `);
    } finally {
        await session.close();
    }
}

async function createMatchVehicleRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (m:Match), (v:Vehicle)
            WITH m, v, rand() as r
            WHERE r < 0.07
            WITH m, v LIMIT 500
            CREATE (m)-[:USED_VEHICLE {
                usageTime: toInteger(rand() * 600), 
                distance: rand() * 1000, 
                efficiency: rand() * 100
            }]->(v)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerPlayerRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p1:Player), (p2:Player)
            WHERE p1 <> p2
            WITH p1, p2, rand() as r
            WHERE r < 0.05
            WITH p1, p2 LIMIT 2000
            CREATE (p1)-[:PLAYER_RELATIONSHIP {
                type: CASE WHEN rand() < 0.5 THEN 'friend' ELSE 'rival' END,
                strength: rand() * 0.8 + 0.2,
                lastInteraction: datetime()
            }]->(p2)
        `);
    } finally {
        await session.close();
    }
}

async function createMatchContractRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (m:Match), (c:Contract)
            WITH m, c, rand() as r
            WHERE r < 0.05
            WITH m, c LIMIT 300
            CREATE (m)-[:HAD_CONTRACT {
                completionTime: toInteger(rand() * 300), 
                reward: toInteger(rand() * 1000), 
                difficulty: rand() * 100
            }]->(c)
        `);
    } finally {
        await session.close();
    }
}

async function createMatchBuyStationRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (m:Match), (bs:BuyStation)
            WITH m, bs, rand() as r
            WHERE r < 0.05
            WITH m, bs LIMIT 300
            CREATE (m)-[:HAD_BUYSTATION {
                usageCount: toInteger(rand() * 10), 
                totalSpent: toInteger(rand() * 5000), 
                efficiency: rand() * 100
            }]->(bs)
        `);
    } finally {
        await session.close();
    }
}

async function createMatchLootBoxRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (m:Match), (lbt:LootBoxType)
            WITH m, lbt, rand() as r
            WHERE r < 0.05
            WITH m, lbt LIMIT 300
            CREATE (m)-[:HAD_LOOTBOX {
                spawnCount: toInteger(rand() * 20), 
                rarity: rand() * 100, 
                lootQuality: rand() * 100
            }]->(lbt)
        `);
    } finally {
        await session.close();
    }
}

async function createLocationRegionRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (l:Location), (r:Region)
            WITH l, r, rand() as rnd
            WHERE rnd < 0.2
            WITH l, r LIMIT 200
            CREATE (l)-[:IN_REGION {
                distance: rand() * 1000, 
                connectivity: rand() * 100, 
                serverLoad: rand() * 100
            }]->(r)
        `);
    } finally {
        await session.close();
    }
}

async function createMapVehicleRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (mp:Map), (v:Vehicle)
            WITH mp, v, rand() as r
            WHERE r < 0.2
            WITH mp, v LIMIT 100
            CREATE (mp)-[:SPAWNS_VEHICLE {
                spawnRate: rand(), 
                maxCapacity: toInteger(rand() * 4 + 1), 
                fuelLevel: rand() * 100
            }]->(v)
        `);
    } finally {
        await session.close();
    }
}

async function createMapContractRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (mp:Map), (c:Contract)
            WITH mp, c, rand() as r
            WHERE r < 0.15
            WITH mp, c LIMIT 100
            CREATE (mp)-[:HAS_CONTRACT {
                spawnRate: rand(), 
                difficulty: rand() * 100, 
                reward: toInteger(rand() * 1000)
            }]->(c)
        `);
    } finally {
        await session.close();
    }
}

async function createMapBuyStationRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (mp:Map), (bs:BuyStation)
            WITH mp, bs, rand() as r
            WHERE r < 0.1
            WITH mp, bs LIMIT 100
            CREATE (mp)-[:HAS_BUYSTATION {
                spawnRate: rand(), 
                inventory: toInteger(rand() * 100), 
                priceMultiplier: rand() * 2 + 0.5
            }]->(bs)
        `);
    } finally {
        await session.close();
    }
}

async function createMapLootBoxRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (mp:Map), (lbt:LootBoxType)
            WITH mp, lbt, rand() as r
            WHERE r < 0.12
            WITH mp, lbt LIMIT 100
            CREATE (mp)-[:SPAWNS_LOOTBOX {
                spawnRate: rand(), 
                rarity: rand() * 100, 
                respawnTime: toInteger(rand() * 600)
            }]->(lbt)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerSoftwareRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (sv:SoftwareVersion)
            WITH p, sv, rand() as r
            WHERE r < 0.05
            WITH p, sv LIMIT 1500
            CREATE (p)-[:USES_SOFTWARE {
                compatibility: rand() * 100, 
                lastUpdate: datetime(), 
                performance: rand() * 100
            }]->(sv)
        `);
    } finally {
        await session.close();
    }
}

async function createPlayerPerkRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player), (perk:Perk)
            WITH p, perk, rand() as r
            WHERE r < 0.05
            WITH p, perk LIMIT 1500
            CREATE (p)-[:HAS_PERK {
                effectiveness: rand() * 100, 
                timeUsed: toInteger(rand() * 100), 
                customization: rand() * 100
            }]->(perk)
        `);
    } finally {
        await session.close();
    }
}

async function createReportedByRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p1:Player)-[:REPORTED]->(p2:Player)
            WITH p1, p2 LIMIT 500
            CREATE (p1)-[:REPORTED_BY {
                timestamp: datetime(), 
                reason: 'suspicious_activity', 
                severity: rand() * 100
            }]->(p2)
        `);
    } finally {
        await session.close();
    }
}

async function createWonMatchRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player)-[:PLAYED_IN {win: true}]->(m:Match)
            WITH p, m LIMIT 500
            CREATE (p)-[:WON_MATCH {
                position: 1, 
                score: toInteger(rand() * 10000), 
                timeAlive: toInteger(rand() * 1800)
            }]->(m)
        `);
    } finally {
        await session.close();
    }
}

async function createLostMatchRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player)-[:PLAYED_IN {win: false}]->(m:Match)
            WITH p, m LIMIT 1000
            CREATE (p)-[:LOST_MATCH {
                position: toInteger(rand() * 50 + 1), 
                score: toInteger(rand() * 5000), 
                timeAlive: toInteger(rand() * 900)
            }]->(m)
        `);
    } finally {
        await session.close();
    }
}

async function createMasteredWeaponRelationships() {
    const session = driver.session();
    try {
        await session.run(`
            MATCH (p:Player)-[:USED_WEAPON]->(w:Weapon)
            WITH p, w, rand() as r
            WHERE r < 0.15
            WITH p, w LIMIT 1000
            CREATE (p)-[:MASTERED_WEAPON {
                proficiency: rand() * 100, 
                kills: toInteger(rand() * 200), 
                accuracy: rand() * 100, 
                timeUsed: toInteger(rand() * 1000)
            }]->(w)
        `);
    } finally {
        await session.close();
    }
}
