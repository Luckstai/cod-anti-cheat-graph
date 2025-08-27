import { driver } from './neo4jClient';
import { loadouts } from '../../shared/datasets';

export async function createLoadouts(
    weapons: any[],
    perkPackages: any[],
    count = 30
) {
    const session = driver.session();
    const txc = session.beginTransaction();

    // Usar apenas os primeiros 'count' loadouts dos datasets compartilhados
    const loadoutsToCreate = loadouts.slice(0, count);

    for (let i = 0; i < loadoutsToCreate.length; i++) {
        const loadout = loadoutsToCreate[i];

        // Encontrar weapons e perkPackages válidos baseado nos IDs dos datasets
        const primaryWeapon =
            weapons.find(w => w.id === loadout.primaryWeaponId.toString()) ||
            weapons[0];
        const secondaryWeapon =
            weapons.find(w => w.id === loadout.secondaryWeaponId.toString()) ||
            weapons[1];
        const perkPackage =
            perkPackages.find(p => p.id === loadout.perkPackageId.toString()) ||
            perkPackages[0];

        await txc.run(
            `
            CREATE (l:Loadout {
                id: $id,
                primaryWeaponId: $primaryWeaponId,
                secondaryWeaponId: $secondaryWeaponId,
                perkPackageId: $perkPackageId,
                tacticalEquipment: $tacticalEquipment,
                lethalEquipment: $lethalEquipment
            })
        `,
            {
                id: (i + 1).toString(),
                primaryWeaponId: primaryWeapon.id,
                secondaryWeaponId: secondaryWeapon.id,
                perkPackageId: perkPackage.id,
                tacticalEquipment: loadout.tacticalEquipment,
                lethalEquipment: loadout.lethalEquipment
            }
        );
    }

    await txc.commit();
    await session.close();
    console.log(`✅ ${loadoutsToCreate.length} loadouts criados no Neo4j`);
    return loadoutsToCreate.map((loadout, index) => ({
        id: (index + 1).toString(),
        ...loadout
    }));
}
