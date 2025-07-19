// prisma/data/softwareVersions.ts
export interface SoftwareVersion {
    version: string;
    os: string;
    driverGpu: string;
    releaseDate: Date; // DateTime for Prisma
}

export const softwareVersions: SoftwareVersion[] = [
    {
        version: '1.0.0',
        os: 'Windows 10 64-bit',
        driverGpu: 'NVIDIA GeForce Game Ready Driver 445.87',
        releaseDate: new Date('2021-05-18')
    },
    {
        version: '2.0.0',
        os: 'Windows 11 64-bit',
        driverGpu: 'NVIDIA GeForce Game Ready Driver 466.11',
        releaseDate: new Date('2022-03-22')
    },
    {
        version: '3.0.1',
        os: 'Xbox Series X OS',
        driverGpu: '',
        releaseDate: new Date('2022-11-10')
    },
    {
        version: '3.1.0',
        os: 'PlayStation 5 OS',
        driverGpu: '',
        releaseDate: new Date('2023-02-14')
    },
    {
        version: '4.0.0',
        os: 'Windows 10 64-bit',
        driverGpu: 'AMD Radeon Software Adrenalin 22.4.2',
        releaseDate: new Date('2023-07-01')
    },
    {
        version: '4.0.5',
        os: 'Windows 11 64-bit',
        driverGpu: 'Intel Graphics Driver 30.0.101.1010',
        releaseDate: new Date('2023-09-15')
    },
    {
        version: '5.0.0',
        os: 'Windows 11 64-bit',
        driverGpu: 'NVIDIA GeForce Game Ready Driver 526.47',
        releaseDate: new Date('2024-02-20')
    },
    {
        version: '5.1.2',
        os: 'Windows 10 64-bit',
        driverGpu: 'AMD Radeon Software Adrenalin 24.10.1',
        releaseDate: new Date('2024-06-05')
    }
];
