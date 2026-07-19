<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="page-shell settings-shell">
        <header class="page-header"><div><h1>设置</h1></div></header>

        <section v-if="vehicle" class="vehicle-card">
          <span class="vehicle-mark">M</span>
          <span><small>当前车辆</small><strong>{{ vehicle.name }}</strong><em>油箱 {{ (vehicle.tankCapacityMl / 1000).toFixed(1) }} L · {{ vehicle.defaultFuelGrade || '未设置' }} 号</em></span>
        </section>

        <h2 class="settings-label">车辆与显示</h2>
        <div class="settings-group">
          <button @click="router.push('/onboarding')"><span class="symbol">＋</span><span><strong>新增车辆</strong><small>当前共 {{ store.vehicles.length }} 辆</small></span><em>›</em></button>
          <button v-if="store.vehicles.length > 1" @click="selectNextVehicle"><span class="symbol">M</span><span><strong>切换车辆</strong><small>当前：{{ vehicle?.name }}</small></span><em>›</em></button>
          <button @click="toggleUnit"><span class="symbol">100</span><span><strong>油耗单位</strong><small>{{ vehicle ? consumptionUnitLabel(vehicle.consumptionUnit) : '--' }}</small></span><em>›</em></button>
          <button class="static-setting" disabled><span class="symbol">◐</span><span><strong>外观</strong><small>当前版本固定跟随系统</small></span><em></em></button>
        </div>

        <h2 class="settings-label">本地数据</h2>
        <div class="settings-group">
          <button @click="exportBackup"><span class="symbol accent">↓</span><span><strong>导出完整备份</strong><small>{{ lastBackupLabel }}</small></span><em>›</em></button>
          <button @click="fileInput?.click()"><span class="symbol">↑</span><span><strong>从备份恢复</strong><small>支持 MotoFuel JSON 文件</small></span><em>›</em></button>
          <button @click="exportCsv"><span class="symbol">▦</span><span><strong>导出 CSV</strong><small>用于 Excel 等表格软件</small></span><em>›</em></button>
        </div>
        <input ref="fileInput" class="hidden-file" type="file" accept="application/json,.json" @change="importBackup" />
        <p class="privacy-note">所有车辆和加油数据只保存在这台手机中。建议定期导出备份，避免卸载或手机损坏造成数据丢失。</p>

        <h2 class="settings-label">关于</h2>
        <div class="settings-group">
          <button class="static-setting" disabled><span class="symbol">i</span><span><strong>骑迹油耗</strong><small>MVP · 本地离线版</small></span><em></em></button>
        </div>
      </main>
      <ion-toast :is-open="toastOpen" :message="toastMessage" :duration="2600" position="bottom" @did-dismiss="toastOpen = false" />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Capacitor } from '@capacitor/core';
import { Directory, Encoding, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { IonContent, IonPage, IonToast } from '@ionic/vue';
import { consumptionUnitLabel } from '../domain/calculations';
import { motoDatabase } from '../data/database';
import { useMotoStore } from '../stores/motoStore';
import type { BackupData } from '../types';

const store = useMotoStore();
const router = useRouter();
const fileInput = ref<HTMLInputElement | null>(null);
const toastOpen = ref(false);
const toastMessage = ref('');
const lastBackupAt = ref(localStorage.getItem('motofuel.last-backup-at') ?? '');
const vehicle = computed(() => store.currentVehicle);
const lastBackupLabel = computed(() => lastBackupAt.value ? `最近：${new Date(lastBackupAt.value).toLocaleDateString('zh-CN')}` : '尚未备份');

function notify(message: string): void { toastMessage.value = message; toastOpen.value = true; }
function selectNextVehicle(): void {
  if (store.vehicles.length < 2 || !vehicle.value) return;
  const currentIndex = store.vehicles.findIndex((item) => item.id === vehicle.value?.id);
  const nextVehicle = store.vehicles[(currentIndex + 1) % store.vehicles.length];
  store.selectVehicle(nextVehicle.id);
  notify(`已切换到 ${nextVehicle.name}`);
}
function filename(kind: 'backup' | 'records', extension: 'json' | 'csv'): string {
  const stamp = new Date().toISOString().slice(0, 16).replaceAll(':', '').replace('T', '-');
  return `MotoFuel-${kind}-${stamp}.${extension}`;
}
async function shareTextFile(name: string, data: string, mime: string): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    const result = await Filesystem.writeFile({ path: name, data, directory: Directory.Cache, encoding: Encoding.UTF8, recursive: true });
    await Share.share({ title: name, text: '骑迹油耗导出文件', files: [result.uri], dialogTitle: '保存或分享文件' });
    return;
  }
  const blob = new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; anchor.click();
  URL.revokeObjectURL(url);
}
async function exportBackup(): Promise<void> {
  try {
    const data = JSON.stringify(store.createBackup(), null, 2);
    await shareTextFile(filename('backup', 'json'), data, 'application/json');
    lastBackupAt.value = new Date().toISOString();
    localStorage.setItem('motofuel.last-backup-at', lastBackupAt.value);
    notify('备份文件已生成');
  } catch (reason) { notify(reason instanceof Error ? reason.message : '导出失败'); }
}
function csvCell(value: unknown): string { const text = String(value ?? ''); return `"${text.replaceAll('"', '""')}"`; }
async function exportCsv(): Promise<void> {
  const header = ['车辆', '日期时间', '总里程(km)', '加油量(L)', '总金额', '是否加满', '燃油标号', '加油站', '备注'];
  const rows = store.fuelEntries.map((entry) => {
    const entryVehicle = store.vehicles.find((item) => item.id === entry.vehicleId);
    return [entryVehicle?.name, entry.fueledAt, (entry.odometerM / 1000).toFixed(1), (entry.litersMl / 1000).toFixed(2), entry.totalAmountMinor === null ? '' : (entry.totalAmountMinor / 100).toFixed(2), entry.isFullTank ? '是' : '否', entry.fuelGrade, entry.station, entry.note].map(csvCell).join(',');
  });
  try { await shareTextFile(filename('records', 'csv'), `\uFEFF${header.map(csvCell).join(',')}\r\n${rows.join('\r\n')}`, 'text/csv;charset=utf-8'); notify('CSV 文件已生成'); }
  catch (reason) { notify(reason instanceof Error ? reason.message : '导出失败'); }
}
async function importBackup(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  try {
    const backup = JSON.parse(await file.text()) as BackupData;
    if (!window.confirm(`将用备份中的 ${backup.vehicles?.length ?? 0} 辆车、${backup.fuelEntries?.length ?? 0} 条记录替换当前数据。继续吗？`)) return;
    await store.restoreBackup(backup);
    notify('数据恢复成功');
  } catch (reason) { notify(reason instanceof Error ? reason.message : '备份文件无法读取'); }
}
async function toggleUnit(): Promise<void> {
  if (!vehicle.value) return;
  const updated = { ...vehicle.value, consumptionUnit: vehicle.value.consumptionUnit === 'L_PER_100KM' ? 'KM_PER_L' as const : 'L_PER_100KM' as const, updatedAt: new Date().toISOString() };
  await motoDatabase.saveVehicle(updated);
  await store.reload();
  notify(`已切换为 ${consumptionUnitLabel(updated.consumptionUnit)}`);
}
</script>

<style scoped>
.settings-shell { padding-top: calc(7px + env(safe-area-inset-top)); }
.vehicle-card { display: grid; grid-template-columns: 52px 1fr; align-items: center; gap: 12px; padding: 16px; border-radius: 21px; color: white; background: #1f2926; }.vehicle-mark { width: 50px; height: 50px; display: grid; place-items: center; border-radius: 16px; color: #1f2926; background: white; font-size: 20px; font-style: italic; font-weight: 950; }.vehicle-card small, .vehicle-card strong, .vehicle-card em { display: block; }.vehicle-card small { color: #aeb8b3; font-size: 8px; }.vehicle-card strong { margin-top: 3px; font-size: 14px; }.vehicle-card em { margin-top: 4px; color: #cbd2ce; font-size: 8px; font-style: normal; }
.settings-label { margin: 21px 2px 8px; color: var(--mf-muted); font-size: 9px; letter-spacing: .08em; text-transform: uppercase; }.settings-group { overflow: hidden; border: 1px solid var(--mf-line); border-radius: 18px; background: var(--mf-card); }.settings-group button { width: 100%; min-height: 61px; display: grid; grid-template-columns: 32px 1fr auto; align-items: center; gap: 10px; padding: 8px 12px; border: 0; border-bottom: 1px solid var(--mf-line); color: var(--mf-ink); background: transparent; text-align: left; }.settings-group button:last-child { border-bottom: 0; }.settings-group .static-setting { opacity: 1; cursor: default; }.symbol { width: 29px; height: 29px; display: grid; place-items: center; border-radius: 9px; background: var(--mf-bg); font-size: 9px; font-weight: 850; }.symbol.accent { color: var(--mf-accent-dark); background: var(--mf-accent-soft); }.settings-group strong, .settings-group small { display: block; }.settings-group strong { font-size: 11px; }.settings-group small { margin-top: 3px; color: var(--mf-muted); font-size: 8px; }.settings-group em { color: var(--mf-muted); font-size: 17px; font-style: normal; }.privacy-note { margin: 9px 5px 0; color: var(--mf-muted); font-size: 9px; line-height: 1.6; }.hidden-file { display: none; }
</style>
