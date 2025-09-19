/* eslint-disable no-console */
import { PrismaClient, Prisma } from '@prisma/client';

// ====== DATASETS (os que você mostrou) ======
import { platforms } from '../shared/datasets/platforms';
import { gameModes } from '../shared/datasets/gameModes';
import { gameModeTeamSizes } from '../shared/datasets/gameModeTeamSizes';
import { maps as mapDataset } from '../shared/datasets/maps';
import { locations as locationDataset } from '../shared/datasets/locations';
import { hardwareConfigs } from '../shared/datasets/hardware';
import { contracts as contractDataset } from '../shared/datasets/contracts';
import { buyStations as buyStationDataset } from '../shared/datasets/buyStations';
import { lootBoxContents as lootBoxContentsDataset } from '../shared/datasets/lootBoxContents';
import { operators as operatorDataset } from '../shared/datasets/operators';

// ====== PRISMA ======
const prisma = new PrismaClient();

// ====== HELPERS ======
const log = (msg: string) => console.log(`• ${msg}`);

async function ensure<T>(label: string, fn: () => Promise<T>) {
    log(label);
    return fn();
}

function randCoord() {
    // coordenada fictícia simples para spawnLocation
    return {
        x: Math.random() * 1000,
        y: Math.random() * 1000,
        z: Math.random() * 50
    };
}

// ====== SEED ======
async function main() {
    console.log('🚀 Seed estático (Postgres)');

    // 1) Platforms
    await ensure('Platforms…', async () => {
        const n = await prisma.platform.count();
        if (n === 0) {
            await prisma.platform.createMany({
                data: platforms.map(p => ({ name: p.name }))
            });
        }
    });

    // 2) TeamSizeOptions (Solo/Duo/Trio/Quad) — precisamos para a pivot GameModeTeamSize
    await ensure('TeamSizeOptions…', async () => {
        const n = await prisma.teamSizeOption.count();
        if (n === 0) {
            await prisma.teamSizeOption.createMany({
                data: [
                    { label: 'Solo', playersPerTeam: 1 },
                    { label: 'Duo', playersPerTeam: 2 },
                    { label: 'Trio', playersPerTeam: 3 },
                    { label: 'Quad', playersPerTeam: 4 }
                ]
            });
        }
    });

    // 3) Maps
    await ensure('Maps…', async () => {
        const n = await prisma.map.count();
        if (n === 0) {
            await prisma.map.createMany({
                data: mapDataset.map(m => ({
                    name: m.name,
                    sizeKm2: m.sizeKm2,
                    hasGulag: m.hasGulag,
                    description: m.description
                }))
            });
        }
    });

    // 4) GameModes
    await ensure('GameModes…', async () => {
        const n = await prisma.gameMode.count();
        if (n === 0) {
            await prisma.gameMode.createMany({
                data: gameModes.map(g => ({
                    name: g.name,
                    description: g.description,
                    durationMinutes: g.durationMinutes,
                    minPlayers: g.minPlayers,
                    maxPlayers: g.maxPlayers
                }))
            });
        }
    });

    // 5) GameModeTeamSize (pivot) — depende da ordem de inserção (IDs sequenciais)
    await ensure('GameModeTeamSizes…', async () => {
        const n = await prisma.gameModeTeamSize.count();
        if (n === 0) {
            // assumindo que IDs dos GameModes e TeamSizeOptions seguem a ordem inserida acima:
            await prisma.gameModeTeamSize.createMany({
                data: gameModeTeamSizes.map(x => ({
                    gameModeId: x.gameModeId,
                    teamSizeOptionId: x.teamSizeOptionId
                }))
            });
        }
    });

    // 6) Regions (usadas por Match/Matchmaking) — derivamos nomes únicos do dataset de locations
    await ensure('Regions…', async () => {
        const n = await prisma.region.count();
        if (n === 0) {
            const regionNames = Array.from(
                new Set(locationDataset.map(l => l.region))
            );
            await prisma.region.createMany({
                data: regionNames.map(name => ({ name }))
            });
        }
    });

    // 7) Locations (no seu schema, Location tem `region: String`, sem relation com Region)
    await ensure('Locations…', async () => {
        const n = await prisma.location.count();
        if (n === 0) {
            await prisma.location.createMany({
                data: locationDataset.map(l => ({
                    country: l.country,
                    countryCode: l.countryCode,
                    region: l.region,
                    city: l.city,
                    latitude: l.latitude,
                    longitude: l.longitude
                }))
            });
        }
    });

    // 8) Hardware
    await ensure('Hardware…', async () => {
        const n = await prisma.hardware.count();
        if (n === 0) {
            await prisma.hardware.createMany({
                data: hardwareConfigs.map(h => ({
                    cpu: h.cpu,
                    gpu: h.gpu,
                    ramGb: h.ramGb,
                    diskGb: h.diskGb,
                    os: h.os,
                    displayType: h.displayType,
                    screenResolution: h.screenResolution,
                    fieldOfView: h.fieldOfView,
                    isConsole: h.isConsole
                }))
            });
        }
    });

    // 9) SoftwareVersion (não veio dataset — criamos alguns exemplos úteis)
    await ensure('SoftwareVersions…', async () => {
        const n = await prisma.softwareVersion.count();
        if (n === 0) {
            const today = new Date();
            await prisma.softwareVersion.createMany({
                data: [
                    {
                        version: '1.0.0',
                        os: 'Windows 10 64-bit',
                        driverGpu: 'NVIDIA 551.61',
                        releaseDate: new Date(
                            today.getTime() - 1000 * 60 * 60 * 24 * 120
                        )
                    },
                    {
                        version: '1.1.0',
                        os: 'Windows 11 64-bit',
                        driverGpu: 'NVIDIA 552.44',
                        releaseDate: new Date(
                            today.getTime() - 1000 * 60 * 60 * 24 * 90
                        )
                    },
                    {
                        version: '1.2.0',
                        os: 'PlayStation OS',
                        driverGpu: 'AMD 23.12',
                        releaseDate: new Date(
                            today.getTime() - 1000 * 60 * 60 * 24 * 60
                        )
                    },
                    {
                        version: '1.3.0',
                        os: 'Xbox OS',
                        driverGpu: 'AMD 24.1',
                        releaseDate: new Date(
                            today.getTime() - 1000 * 60 * 60 * 24 * 30
                        )
                    }
                ]
            });
        }
    });

    // 10) Operators
    await ensure('Operators…', async () => {
        const n = await prisma.operator.count();
        if (n === 0) {
            await prisma.operator.createMany({
                data: operatorDataset.map(o => ({
                    name: o.name,
                    faction: o.faction,
                    subFaction: o.subFaction
                }))
            });
        }
    });

    // 11) Weapons (mínimo necessário p/ Loadout/Events) — criamos um conjunto canônico
    await ensure('Weapons…', async () => {
        const n = await prisma.weapon.count();
        if (n === 0) {
            await prisma.weapon.createMany({
                data: [
                    {
                        name: 'M4A1',
                        type: 'AR',
                        damage: 42,
                        accuracy: 78,
                        range: 60,
                        control: 75,
                        mobility: 70
                    },
                    {
                        name: 'AK-47',
                        type: 'AR',
                        damage: 47,
                        accuracy: 70,
                        range: 65,
                        control: 68,
                        mobility: 64
                    },
                    {
                        name: 'MP5',
                        type: 'SMG',
                        damage: 35,
                        accuracy: 62,
                        range: 40,
                        control: 80,
                        mobility: 86
                    },
                    {
                        name: 'AX-50',
                        type: 'Sniper',
                        damage: 95,
                        accuracy: 90,
                        range: 95,
                        control: 55,
                        mobility: 40
                    },
                    {
                        name: 'Grau 5.56',
                        type: 'AR',
                        damage: 44,
                        accuracy: 84,
                        range: 62,
                        control: 80,
                        mobility: 72
                    }
                ]
            });
        }
    });

    // 12) Perks + PerkPackages (PerkPackage referencia por ids inteiros nos campos slot1..slot4)
    await ensure('Perks…', async () => {
        const n = await prisma.perk.count();
        if (n === 0) {
            await prisma.perk.createMany({
                data: [
                    {
                        name: 'Double Time',
                        slot: 1,
                        description: 'Dobrar duração de sprint tático.'
                    },
                    {
                        name: 'E.O.D.',
                        slot: 1,
                        description: 'Reduz dano explosivo.'
                    },
                    {
                        name: 'Overkill',
                        slot: 2,
                        description: 'Carregue duas armas primárias.'
                    },
                    {
                        name: 'Ghost',
                        slot: 2,
                        description: 'Indetectável por UAVs e sensores.'
                    },
                    {
                        name: 'Amped',
                        slot: 3,
                        description: 'Troca de armas mais rápida.'
                    },
                    {
                        name: 'Tracker',
                        slot: 3,
                        description: 'Rastros dos inimigos visíveis.'
                    }
                ]
            });
        }
    });

    await ensure('PerkPackages…', async () => {
        const n = await prisma.perkPackage.count();
        if (n === 0) {
            // buscamos ids de perk por slot/nome para montar alguns pacotes
            const perks = await prisma.perk.findMany({
                orderBy: { id: 'asc' }
            });
            const byName = new Map(perks.map(p => [p.name, p.id]));
            const get = (n: string) => byName.get(n)!;

            await prisma.perkPackage.createMany({
                data: [
                    {
                        name: 'Assault',
                        slot1: get('Double Time'),
                        slot2: get('Overkill'),
                        slot3: get('Amped'),
                        slot4: get('Tracker')
                    },
                    {
                        name: 'Stealth',
                        slot1: get('E.O.D.'),
                        slot2: get('Ghost'),
                        slot3: get('Amped'),
                        slot4: get('Tracker')
                    }
                ]
            });
        }
    });

    // 13) Loadouts (mínimos, usando os ids criados acima)
    await ensure('Loadouts…', async () => {
        const n = await prisma.loadout.count();
        if (n === 0) {
            const weapons = await prisma.weapon.findMany({
                orderBy: { id: 'asc' }
            });
            const pkgs = await prisma.perkPackage.findMany({
                orderBy: { id: 'asc' }
            });
            if (weapons.length >= 2 && pkgs.length >= 1) {
                const W = new Map(weapons.map(w => [w.name, w.id]));
                const P = pkgs[0];

                await prisma.loadout.createMany({
                    data: [
                        {
                            primaryWeaponId: W.get('M4A1')!,
                            secondaryWeaponId: W.get('MP5')!,
                            perkPackageId: P.id,
                            tacticalEquipment: 'Stun Grenade',
                            lethalEquipment: 'Semtex'
                        },
                        {
                            primaryWeaponId: W.get('Grau 5.56')!,
                            secondaryWeaponId: W.get('AX-50')!,
                            perkPackageId: P.id,
                            tacticalEquipment: 'Smoke Grenade',
                            lethalEquipment: 'Claymore'
                        }
                    ]
                });
            }
        }
    });

    // 14) Vehicles + MapVehicles (mínimos)
    await ensure('Vehicles…', async () => {
        const n = await prisma.vehicle.count();
        if (n === 0) {
            await prisma.vehicle.createMany({
                data: [
                    { name: 'UAZ', type: 'Car', maxCapacity: 4 },
                    { name: 'ATV', type: 'Quad', maxCapacity: 2 },
                    { name: 'Helicopter', type: 'Heli', maxCapacity: 4 },
                    { name: 'Boat', type: 'Boat', maxCapacity: 4 }
                ]
            });
        }
    });

    await ensure('MapVehicles…', async () => {
        const n = await prisma.mapVehicle.count();
        if (n === 0) {
            const maps = await prisma.map.findMany();
            const vehicles = await prisma.vehicle.findMany();
            const rows: Prisma.MapVehicleCreateManyInput[] = [];
            for (const m of maps) {
                for (const v of vehicles) {
                    rows.push({
                        mapId: m.id,
                        vehicleId: v.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                }
            }
            if (rows.length) await prisma.mapVehicle.createMany({ data: rows });
        }
    });

    // 15) BuyStations
    await ensure('BuyStations…', async () => {
        const n = await prisma.buyStation.count();
        if (n === 0) {
            await prisma.buyStation.createMany({
                data: buyStationDataset.map(b => ({
                    type: b.type,
                    description: b.description
                }))
            });
        }
    });

    // 16) MapBuyStations (alguns spawns por mapa/estação)
    await ensure('MapBuyStations…', async () => {
        const n = await prisma.mapBuyStation.count();
        if (n === 0) {
            const maps = await prisma.map.findMany();
            const stations = await prisma.buyStation.findMany();
            const rows: Prisma.MapBuyStationCreateManyInput[] = [];
            for (const m of maps) {
                for (const s of stations) {
                    // 2 spawns por combinação
                    rows.push({
                        mapId: m.id,
                        buyStationId: s.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                    rows.push({
                        mapId: m.id,
                        buyStationId: s.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                }
            }
            if (rows.length)
                await prisma.mapBuyStation.createMany({ data: rows });
        }
    });

    // 17) Contracts
    await ensure('Contracts…', async () => {
        const n = await prisma.contract.count();
        if (n === 0) {
            await prisma.contract.createMany({
                data: contractDataset.map(c => ({
                    name: c.name,
                    description: c.description,
                    rewardCash: c.rewardCash,
                    rewardItemType: c.rewardItemType
                }))
            });
        }
    });

    // 18) MapContracts
    await ensure('MapContracts…', async () => {
        const n = await prisma.mapContract.count();
        if (n === 0) {
            const maps = await prisma.map.findMany();
            const contracts = await prisma.contract.findMany();
            const rows: Prisma.MapContractCreateManyInput[] = [];
            for (const m of maps) {
                for (const c of contracts) {
                    // 3 spawns por combinação
                    rows.push({
                        mapId: m.id,
                        contractId: c.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                    rows.push({
                        mapId: m.id,
                        contractId: c.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                    rows.push({
                        mapId: m.id,
                        contractId: c.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                }
            }
            if (rows.length)
                await prisma.mapContract.createMany({ data: rows });
        }
    });

    // 19) LootBoxType (não veio dataset; criamos 4 tipos canônicos)
    await ensure('LootBoxTypes…', async () => {
        const n = await prisma.lootBoxType.count();
        if (n === 0) {
            await prisma.lootBoxType.createMany({
                data: [
                    {
                        name: 'Standard Loot Box',
                        tier: 'Common',
                        color: '#9ca3af'
                    },
                    {
                        name: 'Advanced Loot Box',
                        tier: 'Rare',
                        color: '#3b82f6'
                    },
                    {
                        name: 'Premium Loot Box',
                        tier: 'Epic',
                        color: '#8b5cf6'
                    },
                    {
                        name: 'Legendary Loot Box',
                        tier: 'Legendary',
                        color: '#f59e0b'
                    }
                ]
            });
        }
    });

    // 20) LootBoxContent (do dataset; pressupõe os 4 tipos acima com ids 1..4)
    await ensure('LootBoxContents…', async () => {
        const n = await prisma.lootBoxContent.count();
        if (n === 0) {
            await prisma.lootBoxContent.createMany({
                data: lootBoxContentsDataset.map(c => ({
                    lootBoxTypeId: c.lootBoxTypeId,
                    contentType: c.contentType,
                    minQuantity: c.minQuantity,
                    maxQuantity: c.maxQuantity
                }))
            });
        }
    });

    // 21) MapLootBoxes — alguns spawns por mapa/tipo
    await ensure('MapLootBoxes…', async () => {
        const n = await prisma.mapLootBox.count();
        if (n === 0) {
            const maps = await prisma.map.findMany();
            const types = await prisma.lootBoxType.findMany();
            const rows: Prisma.MapLootBoxCreateManyInput[] = [];
            for (const m of maps) {
                for (const t of types) {
                    // 4 spawns por combinação
                    rows.push({
                        mapId: m.id,
                        lootBoxTypeId: t.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                    rows.push({
                        mapId: m.id,
                        lootBoxTypeId: t.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                    rows.push({
                        mapId: m.id,
                        lootBoxTypeId: t.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                    rows.push({
                        mapId: m.id,
                        lootBoxTypeId: t.id,
                        spawnLocation: randCoord() as Prisma.JsonObject
                    });
                }
            }
            if (rows.length) await prisma.mapLootBox.createMany({ data: rows });
        }
    });

    console.log('✅ Seed estático finalizado.');
}

// ====== RUN ======
main()
    .catch(e => {
        console.error('❌ Erro no seed estático:', e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
