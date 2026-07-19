<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="page-shell records-shell">
        <header class="page-header">
          <div><small>{{ vehicle?.name }}</small><h1>加油记录</h1></div>
          <button class="circle-button" @click="router.push('/fuel')">＋</button>
        </header>

        <div class="filter-row">
          <button v-for="option in filters" :key="option.value" :class="{ active: filter === option.value }" @click="filter = option.value">{{ option.label }}</button>
        </div>

        <template v-if="groups.length">
          <section v-for="group in groups" :key="group.key" class="month-group">
            <div class="month-heading">
              <span><strong>{{ group.label }}</strong><small>{{ group.entries.length }} 次加油</small></span>
              <span><strong>¥ {{ money(group.amountMinor) }}</strong><small>{{ group.liters.toFixed(2) }} L</small></span>
            </div>
            <div class="timeline">
              <button v-for="entry in group.entries" :key="entry.id" class="timeline-entry" @click="selected = entry">
                <span :class="['dot', { partial: !entry.isFullTank }]" />
                <span class="entry-date"><strong>{{ monthDay(entry.fueledAt) }}</strong><small>{{ time(entry.fueledAt) }}</small></span>
                <span class="entry-main"><strong>{{ (entry.odometerM / 1000).toFixed(1) }} km</strong><small>{{ (entry.litersMl / 1000).toFixed(2) }} L · {{ entry.totalAmountMinor === null ? '未记金额' : `¥${money(entry.totalAmountMinor)}` }}</small><em :class="{ partial: !entry.isFullTank }">{{ entry.isFullTank ? '已加满' : '未加满' }}</em></span>
                <span v-if="store.intervalByEndEntryId.get(entry.id)" class="entry-result"><strong>{{ formatConsumption(store.intervalByEndEntryId.get(entry.id)?.consumptionLPer100Km ?? null, vehicle?.consumptionUnit ?? 'L_PER_100KM') }}</strong><small>{{ unitLabel }}</small></span>
                <span v-else class="entry-result pending"><strong>{{ entry.isFullTank ? '起点' : '待合并' }}</strong><small>{{ entry.isFullTank ? '等待下一次' : '不单独计算' }}</small></span>
              </button>
            </div>
          </section>
        </template>
        <div v-else class="empty-state"><strong>没有符合条件的记录</strong><span>添加一次加油，或切换上方筛选条件。</span></div>
      </main>

      <ion-modal :is-open="Boolean(selected)" :initial-breakpoint="0.72" :breakpoints="[0, 0.72, 0.94]" @did-dismiss="selected = null">
        <ion-content v-if="selected" class="detail-sheet">
          <div class="sheet-body">
            <span class="sheet-date">{{ fullDate(selected.fueledAt) }}</span>
            <h2>加油记录详情</h2>
            <div v-if="selectedInterval" class="detail-hero">
              <span><small>本区间油耗</small><strong>{{ formatConsumption(selectedInterval.consumptionLPer100Km, vehicle?.consumptionUnit ?? 'L_PER_100KM') }} <em>{{ unitLabel }}</em></strong></span>
              <span class="good-pill">{{ selectedInterval.isSuspicious ? '建议检查' : '状态正常' }}</span>
            </div>
            <div v-else class="info-banner">{{ selected.isFullTank ? '这是计算起点，需要下一次加满才能生成油耗。' : '这次未加满，将合并到下一个满箱区间。' }}</div>
            <dl class="detail-grid">
              <div><dt>总里程</dt><dd>{{ (selected.odometerM / 1000).toFixed(1) }} km</dd></div>
              <div><dt>加油量</dt><dd>{{ (selected.litersMl / 1000).toFixed(2) }} L</dd></div>
              <div><dt>总金额</dt><dd>{{ selected.totalAmountMinor === null ? '--' : `¥${money(selected.totalAmountMinor)}` }}</dd></div>
              <div><dt>燃油标号</dt><dd>{{ selected.fuelGrade || '--' }}</dd></div>
            </dl>
            <div v-if="selectedInterval" class="calculation-box">
              <strong>计算依据</strong>
              <p>{{ selectedInterval.liters.toFixed(2) }} L ÷ {{ selectedInterval.distanceKm.toFixed(1) }} km × 100</p>
              <small v-if="selectedInterval.partialFillCount">包含 {{ selectedInterval.partialFillCount }} 次未加满记录</small>
              <small v-else>连续两次加满记录</small>
            </div>
            <div v-if="selected.station || selected.note" class="note-box"><strong>{{ selected.station || '备注' }}</strong><p>{{ selected.note || '没有备注' }}</p></div>
            <div class="detail-actions"><button @click="editSelected">编辑记录</button><button class="danger" @click="deleteSelected">删除</button></div>
          </div>
        </ion-content>
      </ion-modal>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonModal, IonPage } from '@ionic/vue';
import { consumptionUnitLabel, formatConsumption } from '../domain/calculations';
import { useMotoStore } from '../stores/motoStore';
import type { FuelEntry } from '../types';

type Filter = 'all' | 'full' | 'partial';
const store = useMotoStore();
const router = useRouter();
const filter = ref<Filter>('all');
const selected = ref<FuelEntry | null>(null);
const filters: { label: string; value: Filter }[] = [{ label: '全部', value: 'all' }, { label: '仅加满', value: 'full' }, { label: '未加满', value: 'partial' }];
const vehicle = computed(() => store.currentVehicle);
const unitLabel = computed(() => consumptionUnitLabel(vehicle.value?.consumptionUnit ?? 'L_PER_100KM'));
const selectedInterval = computed(() => selected.value ? store.intervalByEndEntryId.get(selected.value.id) ?? null : null);
const filteredEntries = computed(() => store.currentEntries.filter((entry) => filter.value === 'all' || (filter.value === 'full' ? entry.isFullTank : !entry.isFullTank)));
const groups = computed(() => {
  const result = new Map<string, { key: string; label: string; entries: FuelEntry[]; amountMinor: number; liters: number }>();
  for (const entry of filteredEntries.value) {
    const date = new Date(entry.fueledAt);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    if (!result.has(key)) result.set(key, { key, label: `${date.getFullYear()} 年 ${date.getMonth() + 1} 月`, entries: [], amountMinor: 0, liters: 0 });
    const group = result.get(key)!;
    group.entries.push(entry);
    group.amountMinor += entry.totalAmountMinor ?? 0;
    group.liters += entry.litersMl / 1000;
  }
  return [...result.values()];
});

function money(minor: number): string { return (minor / 100).toFixed(2); }
function monthDay(iso: string): string { const date = new Date(iso); return `${date.getMonth() + 1}月${String(date.getDate()).padStart(2, '0')}日`; }
function time(iso: string): string { return new Date(iso).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false }); }
function fullDate(iso: string): string { return new Date(iso).toLocaleString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }); }
async function editSelected(): Promise<void> { if (selected.value) { const id = selected.value.id; selected.value = null; await router.push(`/fuel/${id}`); } }
async function deleteSelected(): Promise<void> {
  if (!selected.value || !window.confirm('删除后，相邻油耗区间会重新计算。确定删除吗？')) return;
  const id = selected.value.id;
  selected.value = null;
  await store.deleteFuel(id);
}
</script>

<style scoped>
.records-shell { padding-top: calc(7px + env(safe-area-inset-top)); }
.filter-row { display: flex; gap: 7px; margin: 0 0 18px; }.filter-row button { padding: 8px 13px; border: 1px solid var(--mf-line); border-radius: 999px; color: var(--mf-muted); background: var(--mf-card); font-size: 10px; font-weight: 750; }.filter-row button.active { color: white; border-color: var(--mf-ink); background: var(--mf-ink); }
.month-group + .month-group { margin-top: 23px; }.month-heading { display: flex; justify-content: space-between; align-items: flex-end; margin: 0 2px 8px; }.month-heading span:last-child { text-align: right; }.month-heading strong, .month-heading small { display: block; }.month-heading strong { font-size: 11px; }.month-heading small { margin-top: 3px; color: var(--mf-muted); font-size: 8px; }
.timeline { position: relative; }.timeline::before { content: ''; position: absolute; left: 7px; top: 22px; bottom: 22px; width: 1px; background: var(--mf-line); }
.timeline-entry { position: relative; width: 100%; min-height: 73px; display: grid; grid-template-columns: 15px 62px 1fr auto; gap: 7px; align-items: center; padding: 8px 0; border: 0; border-bottom: 1px solid var(--mf-line); color: var(--mf-ink); background: transparent; text-align: left; }
.dot { z-index: 1; width: 9px; height: 9px; margin-left: 3px; border: 2px solid var(--mf-bg); border-radius: 50%; background: var(--mf-green); box-shadow: 0 0 0 2px var(--mf-green); }.dot.partial { background: var(--mf-bg); box-shadow: 0 0 0 2px var(--mf-warning); }
.entry-date strong, .entry-date small, .entry-main strong, .entry-main small, .entry-main em, .entry-result strong, .entry-result small { display: block; }.entry-date strong { font-size: 9px; }.entry-date small, .entry-main small, .entry-result small { margin-top: 4px; color: var(--mf-muted); font-size: 7px; }.entry-main strong { font-size: 10px; }.entry-main em { width: max-content; margin-top: 4px; padding: 2px 5px; border-radius: 4px; color: var(--mf-green); background: var(--mf-green-soft); font-size: 7px; font-style: normal; font-weight: 800; }.entry-main em.partial { color: var(--mf-warning); background: #f5ead6; }.entry-result { text-align: right; }.entry-result strong { color: var(--mf-green); font-size: 12px; }.entry-result.pending strong { color: var(--mf-warning); font-size: 8px; }
.sheet-body { padding: 22px 18px calc(26px + env(safe-area-inset-bottom)); }.sheet-date { color: var(--mf-muted); font-size: 9px; }.sheet-body h2 { margin: 4px 0 15px; font-size: 21px; }.detail-hero { display: flex; justify-content: space-between; align-items: center; padding: 15px; border-radius: 17px; color: white; background: #1f2926; }.detail-hero small, .detail-hero strong { display: block; }.detail-hero small { color: #b8c1bc; font-size: 8px; }.detail-hero strong { margin-top: 4px; font-size: 25px; }.detail-hero em { color: #c6ceca; font-size: 8px; font-style: normal; }.good-pill { padding: 5px 8px; border-radius: 999px; color: var(--mf-green); background: var(--mf-green-soft); font-size: 8px; font-weight: 800; }
.detail-grid { display: grid; grid-template-columns: 1fr 1fr; margin: 12px 0 0; border: 1px solid var(--mf-line); border-radius: 15px; overflow: hidden; }.detail-grid div { padding: 12px; border-right: 1px solid var(--mf-line); border-bottom: 1px solid var(--mf-line); }.detail-grid div:nth-child(2n) { border-right: 0; }.detail-grid div:nth-last-child(-n+2) { border-bottom: 0; }.detail-grid dt { color: var(--mf-muted); font-size: 8px; }.detail-grid dd { margin: 4px 0 0; font-size: 11px; font-weight: 800; }
.calculation-box, .note-box { margin-top: 11px; padding: 13px; border-radius: 15px; background: var(--mf-bg); }.calculation-box strong, .note-box strong { font-size: 10px; }.calculation-box p { margin: 7px 0; font-family: ui-monospace, monospace; font-size: 10px; }.calculation-box small, .note-box p { color: var(--mf-muted); font-size: 8px; }.note-box p { margin: 6px 0 0; }
.detail-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 13px; }.detail-actions button { min-height: 45px; border: 0; border-radius: 13px; color: white; background: var(--mf-accent); font-size: 10px; font-weight: 800; }.detail-actions .danger { border: 1px solid #e4c7bd; color: #b54729; background: transparent; }
</style>

