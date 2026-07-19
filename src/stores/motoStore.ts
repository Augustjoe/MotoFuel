import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { motoDatabase } from '../data/database';
import {
  buildFuelIntervals,
  sortEntriesAscending,
  weightedAverageConsumption,
  weightedCostPerKm,
} from '../domain/calculations';
import type { BackupData, FuelDraft, FuelEntry, Vehicle, VehicleDraft } from '../types';

const CURRENT_VEHICLE_KEY = 'motofuel.current-vehicle-id';

function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export const useMotoStore = defineStore('moto', () => {
  const vehicles = ref<Vehicle[]>([]);
  const fuelEntries = ref<FuelEntry[]>([]);
  const currentVehicleId = ref(localStorage.getItem(CURRENT_VEHICLE_KEY) ?? '');
  const initialized = ref(false);
  const busy = ref(false);

  const currentVehicle = computed(
    () => vehicles.value.find((vehicle) => vehicle.id === currentVehicleId.value) ?? vehicles.value[0] ?? null,
  );
  const currentEntriesAscending = computed(() => {
    if (!currentVehicle.value) return [];
    return sortEntriesAscending(
      fuelEntries.value.filter((entry) => entry.vehicleId === currentVehicle.value?.id),
    );
  });
  const currentEntries = computed(() => [...currentEntriesAscending.value].reverse());
  const intervals = computed(() => buildFuelIntervals(currentEntriesAscending.value));
  const intervalByEndEntryId = computed(
    () => new Map(intervals.value.map((interval) => [interval.endEntryId, interval])),
  );
  const latestInterval = computed(() => intervals.value.at(-1) ?? null);
  const averageConsumption = computed(() => weightedAverageConsumption(intervals.value));
  const averageCostPerKmMinor = computed(() => weightedCostPerKm(intervals.value));
  const lastOdometerKm = computed(() => {
    const last = currentEntriesAscending.value.at(-1);
    return (last?.odometerM ?? currentVehicle.value?.baselineOdometerM ?? 0) / 1000;
  });
  const currentMonthAmountMinor = computed(() => {
    const now = new Date();
    return currentEntries.value
      .filter((entry) => {
        const date = new Date(entry.fueledAt);
        return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
      })
      .reduce((sum, entry) => sum + (entry.totalAmountMinor ?? 0), 0);
  });

  async function initialize(): Promise<void> {
    if (initialized.value) return;
    busy.value = true;
    try {
      await motoDatabase.initialize();
      await reload();
      initialized.value = true;
    } finally {
      busy.value = false;
    }
  }

  async function reload(): Promise<void> {
    vehicles.value = await motoDatabase.listVehicles();
    fuelEntries.value = await motoDatabase.listFuelEntries();
    if (!vehicles.value.some((vehicle) => vehicle.id === currentVehicleId.value)) {
      currentVehicleId.value = vehicles.value[0]?.id ?? '';
    }
    if (currentVehicleId.value) localStorage.setItem(CURRENT_VEHICLE_KEY, currentVehicleId.value);
  }

  function selectVehicle(id: string): void {
    if (!vehicles.value.some((vehicle) => vehicle.id === id)) return;
    currentVehicleId.value = id;
    localStorage.setItem(CURRENT_VEHICLE_KEY, id);
  }

  async function createVehicle(draft: VehicleDraft): Promise<Vehicle> {
    const now = new Date().toISOString();
    const vehicle: Vehicle = {
      id: newId(),
      name: draft.name.trim(),
      brand: draft.brand?.trim() || null,
      model: draft.model?.trim() || null,
      tankCapacityMl: Math.round(draft.tankCapacityLiters * 1000),
      baselineOdometerM: Math.round(draft.baselineOdometerKm * 1000),
      defaultFuelGrade: draft.defaultFuelGrade?.trim() || null,
      currency: draft.currency ?? 'CNY',
      consumptionUnit: draft.consumptionUnit ?? 'L_PER_100KM',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    await motoDatabase.saveVehicle(vehicle);
    currentVehicleId.value = vehicle.id;
    await reload();
    return vehicle;
  }

  async function saveFuel(draft: FuelDraft): Promise<FuelEntry> {
    const existing = draft.id ? fuelEntries.value.find((entry) => entry.id === draft.id) : undefined;
    const now = new Date().toISOString();
    const entry: FuelEntry = {
      id: draft.id ?? newId(),
      vehicleId: draft.vehicleId,
      fueledAt: new Date(draft.fueledAt).toISOString(),
      odometerM: Math.round(draft.odometerKm * 1000),
      litersMl: Math.round(draft.liters * 1000),
      totalAmountMinor: draft.totalAmount === null ? null : Math.round(draft.totalAmount * 100),
      isFullTank: draft.isFullTank,
      fuelGrade: draft.fuelGrade?.trim() || null,
      station: draft.station?.trim() || null,
      note: draft.note?.trim() || null,
      odometerEvent: draft.odometerEvent ?? 'normal',
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await motoDatabase.saveFuelEntry(entry);
    await reload();
    return entry;
  }

  async function deleteFuel(id: string): Promise<void> {
    await motoDatabase.deleteFuelEntry(id);
    await reload();
  }

  function createBackup(): BackupData {
    return {
      format: 'motofuel-backup',
      formatVersion: 1,
      appVersion: '0.1.0',
      exportedAt: new Date().toISOString(),
      vehicles: vehicles.value,
      fuelEntries: fuelEntries.value,
      settings: { currentVehicleId: currentVehicleId.value },
    };
  }

  async function restoreBackup(backup: BackupData): Promise<void> {
    if (backup.format !== 'motofuel-backup' || backup.formatVersion !== 1) {
      throw new Error('不是受支持的骑迹油耗备份文件');
    }
    if (!Array.isArray(backup.vehicles) || !Array.isArray(backup.fuelEntries)) {
      throw new Error('备份文件缺少车辆或加油记录');
    }
    await motoDatabase.replaceAll(backup);
    const restoredVehicleId = String(backup.settings?.currentVehicleId ?? '');
    currentVehicleId.value = backup.vehicles.some((vehicle) => vehicle.id === restoredVehicleId)
      ? restoredVehicleId
      : backup.vehicles[0]?.id ?? '';
    await reload();
  }

  return {
    vehicles,
    fuelEntries,
    currentVehicleId,
    initialized,
    busy,
    currentVehicle,
    currentEntries,
    currentEntriesAscending,
    intervals,
    intervalByEndEntryId,
    latestInterval,
    averageConsumption,
    averageCostPerKmMinor,
    lastOdometerKm,
    currentMonthAmountMinor,
    initialize,
    reload,
    selectVehicle,
    createVehicle,
    saveFuel,
    deleteFuel,
    createBackup,
    restoreBackup,
  };
});

