export interface OfficeLocationConfig {
  id: string;
  name: string;
  shortName: string;
  latitude: number;
  longitude: number;
  radiusMeters: number;
}

export const BAPAS_LOCATIONS: OfficeLocationConfig[] = [
  {
    id: "POLEWALI",
    name: "Kantor BAPAS Kelas II Polewali (Induk)",
    shortName: "Kantor Induk Polewali",
    latitude: -3.4328,
    longitude: 119.3421,
    radiusMeters: 100,
  },
  {
    id: "MAMUJU",
    name: "Pos BAPAS Mamuju",
    shortName: "Pos BAPAS Mamuju",
    latitude: -2.6738,
    longitude: 118.8876,
    radiusMeters: 250,
  },
  {
    id: "PASANGKAYU",
    name: "Pos BAPAS Pasangkayu",
    shortName: "Pos BAPAS Pasangkayu",
    latitude: -1.1895,
    longitude: 119.3732,
    radiusMeters: 250,
  },
  {
    id: "MAMASA",
    name: "Pos BAPAS Mamasa",
    shortName: "Pos BAPAS Mamasa",
    latitude: -2.9739,
    longitude: 119.3872,
    radiusMeters: 250,
  },
];

export function getOfficeById(id: string): OfficeLocationConfig | undefined {
  return BAPAS_LOCATIONS.find((loc) => loc.id === id);
}
