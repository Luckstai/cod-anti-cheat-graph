export interface HardwareConfig {
  cpu: string;
  gpu: string;
  ramGb: number;
  diskGb: number;
  os: string;
  displayType: string;
  screenResolution: string;
  fieldOfView: number;
  isConsole: boolean;
}

export const hardwareConfigs: HardwareConfig[] = [
  {
    cpu: "Intel Core i9-9900K",
    gpu: "NVIDIA GeForce RTX 3080",
    ramGb: 16,
    diskGb: 1000,
    os: "Windows 11 64-bit",
    displayType: "LED",
    screenResolution: "2560x1440",
    fieldOfView: 110,
    isConsole: false,
  },
  {
    cpu: "AMD Ryzen 9 5900X",
    gpu: "AMD Radeon RX 6800 XT",
    ramGb: 16,
    diskGb: 2000,
    os: "Windows 10 64-bit",
    displayType: "IPS",
    screenResolution: "1920x1080",
    fieldOfView: 100,
    isConsole: false,
  },
  {
    cpu: "Intel Core i5-10400F",
    gpu: "NVIDIA GeForce GTX 1660 Super",
    ramGb: 8,
    diskGb: 500,
    os: "Windows 10 64-bit",
    displayType: "LED",
    screenResolution: "1920x1080",
    fieldOfView: 95,
    isConsole: false,
  },
  {
    cpu: "AMD Ryzen 5 3600",
    gpu: "NVIDIA GeForce RTX 2060",
    ramGb: 16,
    diskGb: 1000,
    os: "Windows 11 64-bit",
    displayType: "VA",
    screenResolution: "2560x1440",
    fieldOfView: 105,
    isConsole: false,
  },
  {
    cpu: "Intel Core i7-8750H",
    gpu: "NVIDIA GeForce GTX 1070 Max-Q",
    ramGb: 16,
    diskGb: 512,
    os: "Windows 10 64-bit",
    displayType: "IPS",
    screenResolution: "1920x1080",
    fieldOfView: 100,
    isConsole: false,
  },
  {
    cpu: "Custom Zen 2 APU",
    gpu: "Integrated AMD Radeon Graphics",
    ramGb: 12,
    diskGb: 500,
    os: "Windows 11 64-bit",
    displayType: "LCD",
    screenResolution: "1600x900",
    fieldOfView: 90,
    isConsole: false,
  },
  {
    cpu: "AMD Jaguar",
    gpu: "Custom AMD GCN",
    ramGb: 8,
    diskGb: 1000,
    os: "Xbox OS",
    displayType: "LCD",
    screenResolution: "1920x1080",
    fieldOfView: 100,
    isConsole: true,
  },
  {
    cpu: "AMD Zen 2 Custom",
    gpu: "Custom AMD RDNA 2",
    ramGb: 16,
    diskGb: 1000,
    os: "PlayStation OS",
    displayType: "OLED",
    screenResolution: "3840x2160",
    fieldOfView: 100,
    isConsole: true,
  },
  {
    cpu: "Intel Core i3-10100",
    gpu: "NVIDIA GeForce GTX 1050 Ti",
    ramGb: 8,
    diskGb: 250,
    os: "Windows 10 64-bit",
    displayType: "LED",
    screenResolution: "1920x1080",
    fieldOfView: 90,
    isConsole: false,
  },
  {
    cpu: "AMD Ryzen 7 3700X",
    gpu: "NVIDIA GeForce RTX 2070",
    ramGb: 16,
    diskGb: 1000,
    os: "Windows 10 64-bit",
    displayType: "IPS",
    screenResolution: "2560x1440",
    fieldOfView: 110,
    isConsole: false,
  },
];
