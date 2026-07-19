import { Capacitor } from '@capacitor/core';
import {
  CapacitorSQLite,
  SQLiteConnection,
  type SQLiteDBConnection,
} from '@capacitor-community/sqlite';
import type { BackupData, FuelEntry, Vehicle } from '../types';

const DATABASE_NAME = 'motofuel';
const DATABASE_VERSION = 1;
const WEB_STORAGE_KEY = 'motofuel.local-database.v1';

interface WebDatabaseShape {
  vehicles: Vehicle[];
  fuelEntries: FuelEntry[];
}

function emptyWebDatabase(): WebDatabaseShape {
  return { vehicles: [], fuelEntries: [] };
}

function rowToVehicle(row: Record<string, unknown>): Vehicle {
  return {
    id: String(row.id),
    name: String(row.name),
    brand: row.brand === null ? null : String(row.brand),
    model: row.model === null ? null : String(row.model),
    tankCapacityMl: Number(row.tank_capacity_ml),
    baselineOdometerM: Number(row.baseline_odometer_m),
    defaultFuelGrade: row.default_fuel_grade === null ? null : String(row.default_fuel_grade),
    currency: String(row.currency),
    consumptionUnit: String(row.consumption_unit) as Vehicle['consumptionUnit'],
    isArchived: Number(row.is_archived) === 1,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function rowToFuelEntry(row: Record<string, unknown>): FuelEntry {
  return {
    id: String(row.id),
    vehicleId: String(row.vehicle_id),
    fueledAt: String(row.fueled_at),
    odometerM: Number(row.odometer_m),
    litersMl: Number(row.liters_ml),
    totalAmountMinor: row.total_amount_minor === null ? null : Number(row.total_amount_minor),
    isFullTank: Number(row.is_full_tank) === 1,
    fuelGrade: row.fuel_grade === null ? null : String(row.fuel_grade),
    station: row.station === null ? null : String(row.station),
    note: row.note === null ? null : String(row.note),
    odometerEvent: String(row.odometer_event) as FuelEntry['odometerEvent'],
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export class MotoDatabase {
  private readonly native = Capacitor.isNativePlatform();
  private sqlite: SQLiteConnection | null = null;
  private db: SQLiteDBConnection | null = null;
  private initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    if (this.native) {
      this.sqlite = new SQLiteConnection(CapacitorSQLite);
      this.db = await this.sqlite.createConnection(
        DATABASE_NAME,
        false,
        'no-encryption',
        DATABASE_VERSION,
        false,
      );
      await this.db.open();
      await this.db.execute(`
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS vehicles (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          brand TEXT,
          model TEXT,
          tank_capacity_ml INTEGER NOT NULL,
          baseline_odometer_m INTEGER NOT NULL,
          default_fuel_grade TEXT,
          currency TEXT NOT NULL,
          consumption_unit TEXT NOT NULL,
          is_archived INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS fuel_entries (
          id TEXT PRIMARY KEY NOT NULL,
          vehicle_id TEXT NOT NULL,
          fueled_at TEXT NOT NULL,
          odometer_m INTEGER NOT NULL,
          liters_ml INTEGER NOT NULL,
          total_amount_minor INTEGER,
          is_full_tank INTEGER NOT NULL,
          fuel_grade TEXT,
          station TEXT,
          note TEXT,
          odometer_event TEXT NOT NULL DEFAULT 'normal',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          FOREIGN KEY (vehicle_id) REFERENCES vehicles(id) ON DELETE CASCADE
        );
        CREATE INDEX IF NOT EXISTS idx_fuel_entries_vehicle_time
          ON fuel_entries(vehicle_id, fueled_at);
      `);
    } else if (!localStorage.getItem(WEB_STORAGE_KEY)) {
      this.writeWebDatabase(emptyWebDatabase());
    }
    this.initialized = true;
  }

  async listVehicles(): Promise<Vehicle[]> {
    await this.initialize();
    if (!this.native) return this.readWebDatabase().vehicles;
    const result = await this.requireDb().query('SELECT * FROM vehicles ORDER BY created_at ASC');
    return (result.values ?? []).map(rowToVehicle);
  }

  async saveVehicle(vehicle: Vehicle, transaction = true): Promise<void> {
    await this.initialize();
    if (!this.native) {
      const data = this.readWebDatabase();
      const index = data.vehicles.findIndex((item) => item.id === vehicle.id);
      if (index >= 0) data.vehicles[index] = vehicle;
      else data.vehicles.push(vehicle);
      this.writeWebDatabase(data);
      return;
    }
    await this.requireDb().run(
      `INSERT INTO vehicles
        (id, name, brand, model, tank_capacity_ml, baseline_odometer_m,
         default_fuel_grade, currency, consumption_unit, is_archived, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         name = excluded.name,
         brand = excluded.brand,
         model = excluded.model,
         tank_capacity_ml = excluded.tank_capacity_ml,
         baseline_odometer_m = excluded.baseline_odometer_m,
         default_fuel_grade = excluded.default_fuel_grade,
         currency = excluded.currency,
         consumption_unit = excluded.consumption_unit,
         is_archived = excluded.is_archived,
         created_at = excluded.created_at,
         updated_at = excluded.updated_at`,
      [
        vehicle.id, vehicle.name, vehicle.brand, vehicle.model, vehicle.tankCapacityMl,
        vehicle.baselineOdometerM, vehicle.defaultFuelGrade, vehicle.currency,
        vehicle.consumptionUnit, vehicle.isArchived ? 1 : 0, vehicle.createdAt, vehicle.updatedAt,
      ],
      transaction,
    );
  }

  async listFuelEntries(): Promise<FuelEntry[]> {
    await this.initialize();
    if (!this.native) return this.readWebDatabase().fuelEntries;
    const result = await this.requireDb().query(
      'SELECT * FROM fuel_entries ORDER BY fueled_at ASC, created_at ASC',
    );
    return (result.values ?? []).map(rowToFuelEntry);
  }

  async saveFuelEntry(entry: FuelEntry, transaction = true): Promise<void> {
    await this.initialize();
    if (!this.native) {
      const data = this.readWebDatabase();
      const index = data.fuelEntries.findIndex((item) => item.id === entry.id);
      if (index >= 0) data.fuelEntries[index] = entry;
      else data.fuelEntries.push(entry);
      this.writeWebDatabase(data);
      return;
    }
    await this.requireDb().run(
      `INSERT OR REPLACE INTO fuel_entries
        (id, vehicle_id, fueled_at, odometer_m, liters_ml, total_amount_minor,
         is_full_tank, fuel_grade, station, note, odometer_event, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.id, entry.vehicleId, entry.fueledAt, entry.odometerM, entry.litersMl,
        entry.totalAmountMinor, entry.isFullTank ? 1 : 0, entry.fuelGrade, entry.station,
        entry.note, entry.odometerEvent, entry.createdAt, entry.updatedAt,
      ],
      transaction,
    );
  }

  async deleteFuelEntry(id: string): Promise<void> {
    await this.initialize();
    if (!this.native) {
      const data = this.readWebDatabase();
      data.fuelEntries = data.fuelEntries.filter((item) => item.id !== id);
      this.writeWebDatabase(data);
      return;
    }
    await this.requireDb().run('DELETE FROM fuel_entries WHERE id = ?', [id]);
  }

  async replaceAll(backup: BackupData): Promise<void> {
    await this.initialize();
    if (!this.native) {
      this.writeWebDatabase({ vehicles: backup.vehicles, fuelEntries: backup.fuelEntries });
      return;
    }

    const db = this.requireDb();
    await db.beginTransaction();
    try {
      await db.execute('DELETE FROM fuel_entries; DELETE FROM vehicles;', false);
      for (const vehicle of backup.vehicles) await this.saveVehicle(vehicle, false);
      for (const entry of backup.fuelEntries) await this.saveFuelEntry(entry, false);
      await db.commitTransaction();
    } catch (error) {
      await db.rollbackTransaction();
      throw error;
    }
  }

  private requireDb(): SQLiteDBConnection {
    if (!this.db) throw new Error('SQLite 数据库尚未初始化');
    return this.db;
  }

  private readWebDatabase(): WebDatabaseShape {
    const raw = localStorage.getItem(WEB_STORAGE_KEY);
    if (!raw) return emptyWebDatabase();
    try {
      return JSON.parse(raw) as WebDatabaseShape;
    } catch {
      return emptyWebDatabase();
    }
  }

  private writeWebDatabase(data: WebDatabaseShape): void {
    localStorage.setItem(WEB_STORAGE_KEY, JSON.stringify(data));
  }
}

export const motoDatabase = new MotoDatabase();
