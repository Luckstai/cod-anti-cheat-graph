// prisma/data/loadouts.ts
export interface LoadoutData {
    primaryWeaponId: number; // References weapons.ts
    secondaryWeaponId: number; // References weapons.ts
    perkPackageId: number; // References perkPackages.ts
    tacticalEquipment: string;
    lethalEquipment: string;
}

// weapons.ts IDs: 1=M4A1, 2=AK-47, 3=FR 5.56, 4=Grau 5.56, 5=Krig 6, 6=MP5, 7=MP7, 8=Uzi, 9=P90, 10=FFAR 1, 11=M13B, 12=Bruen Mk9, 13=PKM, 14=AX-50
// perkPackages.ts IDs: 1=Early Game Scout, 2=Vanguard Operator, 3=Heavy Support, 4=Mobile Warrior, 5=Late Game Finisher
export const loadouts: LoadoutData[] = [
    // Assault Rifle + SMG loadouts
    {
        primaryWeaponId: 1, // M4A1
        secondaryWeaponId: 6, // MP5
        perkPackageId: 1, // Early Game Scout
        tacticalEquipment: 'Stun Grenade',
        lethalEquipment: 'Semtex'
    },
    {
        primaryWeaponId: 2, // AK-47
        secondaryWeaponId: 7, // MP7
        perkPackageId: 2, // Vanguard Operator
        tacticalEquipment: 'Flash Grenade',
        lethalEquipment: 'C4'
    },
    {
        primaryWeaponId: 4, // Grau 5.56
        secondaryWeaponId: 8, // Uzi
        perkPackageId: 3, // Heavy Support
        tacticalEquipment: 'Smoke Grenade',
        lethalEquipment: 'Claymore'
    },
    {
        primaryWeaponId: 5, // Krig 6
        secondaryWeaponId: 9, // P90
        perkPackageId: 4, // Mobile Warrior
        tacticalEquipment: 'Heartbeat Sensor',
        lethalEquipment: 'Proximity Mine'
    },
    {
        primaryWeaponId: 3, // FR 5.56
        secondaryWeaponId: 10, // FFAR 1
        perkPackageId: 5, // Late Game Finisher
        tacticalEquipment: 'Snapshot Grenade',
        lethalEquipment: 'Molotov Cocktail'
    },
    // LMG + SMG loadouts
    {
        primaryWeaponId: 11, // M13B
        secondaryWeaponId: 6, // MP5
        perkPackageId: 3, // Heavy Support
        tacticalEquipment: 'Smoke Grenade',
        lethalEquipment: 'C4'
    },
    {
        primaryWeaponId: 12, // Bruen Mk9
        secondaryWeaponId: 7, // MP7
        perkPackageId: 2, // Vanguard Operator
        tacticalEquipment: 'Stun Grenade',
        lethalEquipment: 'Semtex'
    },
    {
        primaryWeaponId: 13, // PKM
        secondaryWeaponId: 8, // Uzi
        perkPackageId: 1, // Early Game Scout
        tacticalEquipment: 'Flash Grenade',
        lethalEquipment: 'Claymore'
    },
    // Sniper + Assault Rifle loadouts
    {
        primaryWeaponId: 14, // AX-50
        secondaryWeaponId: 1, // M4A1
        perkPackageId: 4, // Mobile Warrior
        tacticalEquipment: 'Heartbeat Sensor',
        lethalEquipment: 'Proximity Mine'
    },
    {
        primaryWeaponId: 14, // AX-50
        secondaryWeaponId: 2, // AK-47
        perkPackageId: 5, // Late Game Finisher
        tacticalEquipment: 'Snapshot Grenade',
        lethalEquipment: 'Molotov Cocktail'
    },
    // SMG + SMG loadouts (for aggressive play)
    {
        primaryWeaponId: 6, // MP5
        secondaryWeaponId: 7, // MP7
        perkPackageId: 4, // Mobile Warrior
        tacticalEquipment: 'Stun Grenade',
        lethalEquipment: 'Semtex'
    },
    {
        primaryWeaponId: 8, // Uzi
        secondaryWeaponId: 9, // P90
        perkPackageId: 1, // Early Game Scout
        tacticalEquipment: 'Flash Grenade',
        lethalEquipment: 'C4'
    },
    // Assault Rifle + Assault Rifle loadouts
    {
        primaryWeaponId: 1, // M4A1
        secondaryWeaponId: 2, // AK-47
        perkPackageId: 2, // Vanguard Operator
        tacticalEquipment: 'Smoke Grenade',
        lethalEquipment: 'Claymore'
    },
    {
        primaryWeaponId: 4, // Grau 5.56
        secondaryWeaponId: 5, // Krig 6
        perkPackageId: 3, // Heavy Support
        tacticalEquipment: 'Heartbeat Sensor',
        lethalEquipment: 'Proximity Mine'
    },
    {
        primaryWeaponId: 3, // FR 5.56
        secondaryWeaponId: 1, // M4A1
        perkPackageId: 5, // Late Game Finisher
        tacticalEquipment: 'Snapshot Grenade',
        lethalEquipment: 'Molotov Cocktail'
    }
];
