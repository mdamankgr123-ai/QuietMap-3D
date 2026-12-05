export type CrowdLevel = 1 | 2 | 3; // 1 = Empty/Plenty, 2 = Moderate, 3 = Packed
export type NoiseLevel = 1 | 2 | 3; // 1 = Silent, 2 = Lo-Fi/Moderate, 3 = Loud
export type OutletStatus = 'plenty' | 'limited' | 'none';
export type SpotStatus = 'quiet' | 'moderate' | 'busy';

export type BuildingStyle =
  | 'library-tower'
  | 'glass-atrium'
  | 'courtyard-hall'
  | 'rotunda-cafe'
  | 'tech-lab'
  | 'pavilion'
  | 'terrace-block'
  | 'auditorium-wing';

export interface CheckIn {
  id: string;
  author: string;
  initials: string;
  crowd: CrowdLevel;
  noise: NoiseLevel;
  outlets: OutletStatus;
  wifiMbps: number;
  note?: string;
  createdAt: number; // epoch ms
  helpfulCount: number;
}

export interface StudySpot {
  id: string;
  name: string;
  shortName: string;
  category: 'Library' | 'Cafe' | 'Lab' | 'Lounge' | 'Outdoor';
  floor: string;
  openHours: string;
  walkMinutes: number;
  seatsTotal: number;
  hasAC: boolean;
  is24x7: boolean;
  foodAllowed: boolean;
  description: string;
  // 3D world position & architecture
  position: [number, number, number];
  size: [number, number, number];
  rotationY?: number;
  style: BuildingStyle;
  accentColor: string;
  // Hourly baseline occupancy (0-100) for hours 6..23 (18 entries)
  hourlyProfile: number[];
  checkIns: CheckIn[];
}

export interface ComputedSpotMetrics {
  status: SpotStatus;
  quietScore: number; // 0-100 (higher = quieter & better)
  occupancyPercent: number; // 0-100
  noiseDb: number;
  noiseLabel: string;
  crowdLabel: string;
  outlets: OutletStatus;
  wifiMbps: number;
  lastUpdatedMinutes: number;
  confidencePercent: number; // exponential time-decay confidence
}

export interface FilterState {
  search: string;
  onlyQuiet: boolean;
  needOutlets: boolean;
  fastWifi: boolean;
  open24x7: boolean;
  category: 'All' | StudySpot['category'];
}
