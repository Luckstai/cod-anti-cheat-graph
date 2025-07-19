// prisma/seed.ts
import { PrismaClient } from '@prisma/client';
import { clearDatabase } from './clear';

import { platforms } from './datasets/platforms';
import { regions } from './datasets/regions';
import { locations } from './datasets/locations';
import { hardwareConfigs } from './datasets/hardware';
import { softwareVersions } from './datasets/softwaresVersions';
import { perks } from './datasets/perks';
import { perkPackages } from './datasets/perkPackages';
import { weapons } from './datasets/weapons';
import { maps } from './datasets/maps';
import { gameModes } from './datasets/gameModes';
import { teamSizeOptions } from './datasets/teamSizeOptions';
import { gameModeTeamSizes } from './datasets/gameModeTeamSizes';
import { contracts } from './datasets/contracts';
import { mapContracts } from './datasets/mapContracts';
import { buyStations } from './datasets/buyStations';
import { mapBuyStations } from './datasets/mapBuyStations';
import { lootBoxTypes } from './datasets/lootBoxTypes';
import { lootBoxContents } from './datasets/lootBoxContents';
import { mapLootBoxes } from './datasets/mapLootBoxes';
import { vehicles } from './datasets/vehicles';
import { mapVehicles } from './datasets/mapVehicles';
import { operators } from './datasets/operators';
import { loadouts } from './datasets/loadouts';

const prisma = new PrismaClient();

async function main() {
    // Limpar todas as tabelas antes de executar o seed
    await clearDatabase();

    console.log('🌱 Iniciando seed do banco de dados...');

    // static seeds
    await prisma.platform.createMany({ data: platforms });
    await prisma.operator.createMany({ data: operators });
    await prisma.region.createMany({ data: regions });
    // países (opcional: se você adicionou model Country)
    await prisma.location.createMany({ data: locations });
    await prisma.hardware.createMany({ data: hardwareConfigs });
    await prisma.softwareVersion.createMany({ data: softwareVersions });
    await prisma.perk.createMany({ data: perks });
    await prisma.perkPackage.createMany({ data: perkPackages });
    await prisma.weapon.createMany({ data: weapons });
    await prisma.map.createMany({ data: maps });

    // Inserir game modes primeiro
    await prisma.gameMode.createMany({ data: gameModes });

    // Inserir team size options
    await prisma.teamSizeOption.createMany({ data: teamSizeOptions });

    // Buscar os IDs reais dos game modes e team size options
    const createdGameModes = await prisma.gameMode.findMany();
    const createdTeamSizeOptions = await prisma.teamSizeOption.findMany();

    // Mapear os dados de gameModeTeamSizes com os IDs reais
    const gameModeTeamSizesWithRealIds = gameModeTeamSizes.map(item => {
        const gameMode = createdGameModes[item.gameModeId - 1]; // -1 porque os IDs começam em 1
        const teamSizeOption =
            createdTeamSizeOptions[item.teamSizeOptionId - 1];

        return {
            gameModeId: gameMode.id,
            teamSizeOptionId: teamSizeOption.id
        };
    });

    await prisma.gameModeTeamSize.createMany({
        data: gameModeTeamSizesWithRealIds
    });
    await prisma.contract.createMany({ data: contracts });

    // Buscar os IDs reais dos maps e contracts
    const createdMaps = await prisma.map.findMany();
    const createdContracts = await prisma.contract.findMany();

    // Mapear mapContracts com IDs reais
    const mapContractsWithRealIds = mapContracts.map(item => {
        const map = createdMaps[item.mapId - 1];
        const contract = createdContracts[item.contractId - 1];

        return {
            mapId: map.id,
            contractId: contract.id,
            spawnLocation: item.spawnLocation
        };
    });

    await prisma.mapContract.createMany({ data: mapContractsWithRealIds });

    await prisma.buyStation.createMany({ data: buyStations });

    // Buscar os IDs reais dos buy stations
    const createdBuyStations = await prisma.buyStation.findMany();

    // Mapear mapBuyStations com IDs reais
    const mapBuyStationsWithRealIds = mapBuyStations.map(item => {
        const map = createdMaps[item.mapId - 1];
        const buyStation = createdBuyStations[item.buyStationId - 1];

        return {
            mapId: map.id,
            buyStationId: buyStation.id,
            spawnLocation: item.spawnLocation
        };
    });

    await prisma.mapBuyStation.createMany({ data: mapBuyStationsWithRealIds });

    await prisma.lootBoxType.createMany({ data: lootBoxTypes });

    // Buscar os IDs reais dos loot box types
    const createdLootBoxTypes = await prisma.lootBoxType.findMany();

    // Mapear lootBoxContents com IDs reais
    const lootBoxContentsWithRealIds = lootBoxContents.map(item => {
        const lootBoxType = createdLootBoxTypes[item.lootBoxTypeId - 1];

        return {
            lootBoxTypeId: lootBoxType.id,
            contentType: item.contentType,
            minQuantity: item.minQuantity,
            maxQuantity: item.maxQuantity
        };
    });

    await prisma.lootBoxContent.createMany({
        data: lootBoxContentsWithRealIds
    });

    // Mapear mapLootBoxes com IDs reais
    const mapLootBoxesWithRealIds = mapLootBoxes.map(item => {
        const map = createdMaps[item.mapId - 1];
        const lootBoxType = createdLootBoxTypes[item.lootBoxTypeId - 1];

        return {
            mapId: map.id,
            lootBoxTypeId: lootBoxType.id,
            spawnLocation: item.spawnLocation
        };
    });

    await prisma.mapLootBox.createMany({ data: mapLootBoxesWithRealIds });

    await prisma.vehicle.createMany({ data: vehicles });

    // Buscar os IDs reais dos vehicles
    const createdVehicles = await prisma.vehicle.findMany();

    // Mapear mapVehicles com IDs reais
    const mapVehiclesWithRealIds = mapVehicles.map(item => {
        const map = createdMaps[item.mapId - 1];
        const vehicle = createdVehicles[item.vehicleId - 1];

        return {
            mapId: map.id,
            vehicleId: vehicle.id,
            spawnLocation: item.spawnLocation
        };
    });

    await prisma.mapVehicle.createMany({ data: mapVehiclesWithRealIds });

    // Buscar os IDs reais dos weapons e perk packages para criar loadouts
    const createdWeapons = await prisma.weapon.findMany();
    const createdPerkPackages = await prisma.perkPackage.findMany();

    // Mapear loadouts com IDs reais
    const loadoutsWithRealIds = loadouts.map(item => {
        const primaryWeapon = createdWeapons[item.primaryWeaponId - 1];
        const secondaryWeapon = createdWeapons[item.secondaryWeaponId - 1];
        const perkPackage = createdPerkPackages[item.perkPackageId - 1];

        return {
            primaryWeaponId: primaryWeapon.id,
            secondaryWeaponId: secondaryWeapon.id,
            perkPackageId: perkPackage.id,
            tacticalEquipment: item.tacticalEquipment,
            lethalEquipment: item.lethalEquipment
        };
    });

    await prisma.loadout.createMany({ data: loadoutsWithRealIds });

    // 2. Carregar dados de referência para uso dinâmico
    const allPlayers = []; // ex.: gerar jogadores com faker e IDs de platform, location etc.
    // TODO: adicionar lógica de seed dinâmico aqui

    console.log('✅ Seed do banco de dados concluído com sucesso!');
    console.log('🎉 Todos os dados foram inseridos no PostgreSQL.');
}

main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
