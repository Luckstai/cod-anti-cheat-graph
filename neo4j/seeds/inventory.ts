import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

interface InventorySeed {
    id: string;
    playerId: string;
    itemName: string;
    itemType: string;
    equipped: boolean;
    acquiredAt: string;
}

export async function createInventory(players: any[], count = 2000) {
    const session = driver.session();
    const inventory: InventorySeed[] = [];
    const itemTypes = [
        'Weapon Skin',
        'Operator Skin',
        'Emblem',
        'Calling Card',
        'Charm'
    ];
    const itemNames = {
        'Weapon Skin': [
            'Golden Dragon M4A1',
            'Shadow Ops AK-47',
            'Tactical Elite MP5'
        ],
        'Operator Skin': ['Ghost Classic', 'Price Modern', 'Soap Elite'],
        Emblem: ['Warrior', 'Elite', 'Tactical', 'Shadow'],
        'Calling Card': ['Victory', 'Elite', 'Warrior', 'Tactical'],
        Charm: ['Golden Dragon', 'Shadow Ops', 'Tactical Elite']
    };

    for (let i = 0; i < count; i++) {
        const player = faker.helpers.arrayElement(players);
        const itemType = faker.helpers.arrayElement(itemTypes);

        inventory.push({
            id: faker.string.uuid(),
            playerId: player.id,
            itemName: faker.helpers.arrayElement(itemNames[itemType]),
            itemType,
            equipped: faker.datatype.boolean(0.3),
            acquiredAt: faker.date.recent({ days: 30 }).toISOString()
        });
    }
    const txc = session.beginTransaction();
    for (const item of inventory) {
        await txc.run(
            `MATCH (p:Player {id: $playerId})
       CREATE (i:InventoryItem {
         id: $id,
         itemName: $itemName,
         itemType: $itemType,
         equipped: $equipped,
         acquiredAt: datetime($acquiredAt)
       })
       CREATE (p)-[:HAS_ITEM]->(i)`,
            item
        );
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${inventory.length} inventory items criados no Neo4j`);
    return inventory;
}
