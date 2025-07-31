import { createPlayers } from './players';
import { createLocations } from './locations';
import { createWeapons } from './weapons';
import { createMatches } from './matches';
import { createReports } from './reports';
import { createBans } from './bans';
import { createHardwares } from './hardware';
import { createPlatforms } from './platforms';
import { createRegions } from './regions';
import { createSoftwareVersions } from './softwareVersions';
import { createOperators } from './operators';
import { createPerks } from './perks';
import { createPerkPackages } from './perkPackages';
import { createLoadouts } from './loadouts';
import { createMaps } from './maps';
import { createGameModes } from './gameModes';
import { createVehicles } from './vehicles';
import { createContracts } from './contracts';
import { createBuyStations } from './buyStations';
import { createLootBoxTypes } from './lootBoxTypes';
import { createSessions } from './sessions';
import { createPurchases } from './purchases';
import { createInventory } from './inventory';
import { createRelationships } from './relationships';

async function main() {
    console.log('🚀 Iniciando seed completo do Neo4j...');

    // 1. Criar entidades básicas primeiro
    console.log('\n📦 Criando entidades básicas...');
    const players = await createPlayers(500);
    const locations = await createLocations(50);
    const weapons = await createWeapons(20);
    const hardwares = await createHardwares(20);
    const platforms = await createPlatforms();
    const regions = await createRegions();
    const softwareVersions = await createSoftwareVersions(10);
    const operators = await createOperators(15);
    const perks = await createPerks(20);
    const perkPackages = await createPerkPackages(10);
    const loadouts = await createLoadouts(weapons, perkPackages, 30);
    const maps = await createMaps(8);
    const gameModes = await createGameModes(6);
    const vehicles = await createVehicles(10);
    const contracts = await createContracts(8);
    const buyStations = await createBuyStations(5);
    const lootBoxTypes = await createLootBoxTypes(6);

    // 2. Criar entidades que dependem das básicas
    console.log('\n🎮 Criando entidades de gameplay...');
    const matches = await createMatches(100);

    // 3. Criar entidades de relacionamento
    console.log('\n🔗 Criando entidades de relacionamento...');
    await createReports(players, matches, 100);
    await createBans(players, 20);
    await createSessions(players, locations, 2000);
    await createPurchases(players, 1000);
    await createInventory(players, 2000);

    // 4. Criar relacionamentos ricos entre todas as entidades
    console.log('\n🌐 Criando relacionamentos complexos...');
    await createRelationships();

    console.log('\n🎉 Seed completo do Neo4j finalizado com sucesso!');
    console.log(`📊 Resumo:
  - Players: ${players.length}
  - Locations: ${locations.length}
  - Weapons: ${weapons.length}
  - Hardwares: ${hardwares.length}
  - Platforms: ${platforms.length}
  - Regions: ${regions.length}
  - SoftwareVersions: ${softwareVersions.length}
  - Operators: ${operators.length}
  - Perks: ${perks.length}
  - PerkPackages: ${perkPackages.length}
  - Loadouts: ${loadouts.length}
  - Maps: ${maps.length}
  - GameModes: ${gameModes.length}
  - Vehicles: ${vehicles.length}
  - Contracts: ${contracts.length}
  - BuyStations: ${buyStations.length}
  - LootBoxTypes: ${lootBoxTypes.length}
  - Matches: ${matches.length}
  - E muito mais relacionamentos ricos para detecção de hackers!`);
}

main()
    .then(() => {
        console.log('✅ Seed Neo4j concluído!');
        process.exit(0);
    })
    .catch(error => {
        console.error('❌ Erro no seed:', error);
        process.exit(1);
    });
