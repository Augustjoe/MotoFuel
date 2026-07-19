export type ConsumptionUnit = 'L_PER_100KM' | 'KM_PER_L';

export interface Vehicle {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  tankCapacityMl: number;
  baselineOdometerM: number;
  defaultFuelGrade: string | null;
  currency: string;
  consumptionUnit: ConsumptionUnit;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface FuelEntry {
  id: string;
  vehicleId: string;
  fueledAt: string;
  odometerM: number;
  litersMl: number;
  totalAmountMinor: number | null;
  isFullTank: boolean;
  fuelGrade: string | null;
  station: string | null;
  note: string | null;
  odometerEvent: 'normal' | 'reset' | 'replacement';
  createdAt: string;
  updatedAt: string;
}

export interface FuelInterval {
  id: string;
  vehicleId: string;
  startEntryId: string;
  endEntryId: string;
  startedAt: string;
  endedAt: string;
  distanceKm: number;
  liters: number;
  amountMinor: number | null;
  partialFillCount: number;
  consumptionLPer100Km: number;
  efficiencyKmPerLiter: number;
  costPerKmMinor: number | null;
  isSuspicious: boolean;
}

export interface VehicleDraft {
  name: string;
  brand?: string;
  model?: string;
  tankCapacityLiters: number;
  baselineOdometerKm: number;
  defaultFuelGrade?: string;
  currency?: string;
  consumptionUnit?: ConsumptionUnit;
}

export interface FuelDraft {
  id?: string;
  vehicleId: string;
  fueledAt: string;
  odometerKm: number;
  liters: number;
  totalAmount: number | null;
  isFullTank: boolean;
  fuelGrade?: string;
  station?: string;
  note?: string;
  odometerEvent?: FuelEntry['odometerEvent'];
}

export interface BackupData {
  format: 'motofuel-backup';
  formatVersion: 1;
  appVersion: string;
  exportedAt: string;
  vehicles: Vehicle[];
  fuelEntries: FuelEntry[];
  settings: Record<string, unknown>;
}

