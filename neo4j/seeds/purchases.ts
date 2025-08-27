import { driver } from './neo4jClient';
import { faker } from '@faker-js/faker';

interface PurchaseSeed {
    id: string;
    playerId: string;
    item: string;
    itemType: string;
    priceUsd: number;
    purchaseTime: string;
    paymentMethod: string;
}

export async function createPurchases(players: any[], count = 1000) {
    const session = driver.session();
    const purchases: PurchaseSeed[] = [];
    const itemTypes = [
        'Skin',
        'Bundle',
        'Battle Pass',
        'COD Points',
        'Operator'
    ];
    const itemNames = {
        Skin: ['Golden Dragon', 'Shadow Ops', 'Tactical Elite', 'Urban Camo'],
        Bundle: ['Warrior Pack', 'Elite Collection', 'Tactical Bundle'],
        'Battle Pass': ['Season 1', 'Season 2', 'Season 3'],
        'COD Points': ['1000 CP', '2000 CP', '5000 CP'],
        Operator: ['Ghost', 'Price', 'Soap', 'Gaz']
    };
    const paymentMethods = ['Credit Card', 'PayPal', 'Gift Card', 'Crypto'];

    for (let i = 0; i < count; i++) {
        const player = faker.helpers.arrayElement(players);
        const itemType = faker.helpers.arrayElement(itemTypes);

        purchases.push({
            id: faker.string.uuid(),
            playerId: player.id,
            item: faker.helpers.arrayElement(itemNames[itemType]),
            itemType,
            priceUsd: faker.number.float({
                min: 5,
                max: 100,
                fractionDigits: 2
            }),
            purchaseTime: faker.date.recent({ days: 30 }).toISOString(),
            paymentMethod: faker.helpers.arrayElement(paymentMethods)
        });
    }
    const txc = session.beginTransaction();
    for (const purchase of purchases) {
        await txc.run(
            `MATCH (p:Player {id: $playerId})
       CREATE (pu:Purchase {
         id: $id,
         item: $item,
         itemType: $itemType,
         priceUsd: $priceUsd,
         purchaseTime: datetime($purchaseTime),
         paymentMethod: $paymentMethod
       })
       CREATE (p)-[:PURCHASED]->(pu)`,
            purchase
        );
    }
    await txc.commit();
    await session.close();
    console.log(`✅ ${purchases.length} purchases criadas no Neo4j`);
    return purchases;
}
