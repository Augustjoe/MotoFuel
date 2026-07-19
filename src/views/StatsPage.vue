<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main class="page-shell stats-shell">
        <header class="page-header"><div><small>{{ vehicle?.name }}</small><h1>统计分析</h1></div><span class="unit-badge">{{ unitLabel }}</span></header>

        <section class="chart-card">
          <div class="chart-heading"><span><small>平均油耗</small><strong>{{ formatConsumption(store.averageConsumption, vehicle?.consumptionUnit ?? 'L_PER_100KM') }} <em>{{ unitLabel }}</em></strong></span><span class="interval-count">{{ intervals.length }} 个区间</span></div>
          <div v-if="intervals.length >= 2" class="chart-wrap">
            <svg viewBox="0 0 320 180" role="img" aria-label="油耗趋势">
              <line v-for="y in [30, 80, 130]" :key="y" x1="20" :y1="y" x2="310" :y2="y" class="grid-line" />
              <polyline :points="chartPoints" class="chart-line" />
              <circle v-for="point in chartPointList" :key="`${point.x}-${point.y}`" :cx="point.x" :cy="point.y" r="4" class="chart-dot" />
            </svg>
            <div class="chart-labels"><span>{{ shortDate(intervals[0].endedAt) }}</span><span>{{ shortDate(intervals.at(-1)!.endedAt) }}</span></div>
          </div>
          <div v-else class="chart-empty">至少需要 2 个有效满箱区间才能显示趋势。</div>
          <div class="chart-footer"><span>最佳 {{ best === null ? '--' : best.toFixed(2) }}</span><span>最高 {{ worst === null ? '--' : worst.toFixed(2) }}</span></div>
        </section>

        <h2 class="summary-title">累计汇总</h2>
        <div class="summary-grid">
          <article><small>累计加油</small><strong>{{ totalLiters.toFixed(2) }} L</strong><span>{{ store.currentEntries.length }} 次</span></article>
          <article><small>累计费用</small><strong>¥ {{ money(totalAmountMinor) }}</strong><span>已记录金额</span></article>
          <article><small>有效里程</small><strong>{{ totalDistance.toFixed(0) }} km</strong><span>{{ intervals.length }} 个区间</span></article>
          <article><small>每公里成本</small><strong>{{ store.averageCostPerKmMinor === null ? '--' : `¥ ${(store.averageCostPerKmMinor / 100).toFixed(2)}` }}</strong><span>燃油费用</span></article>
        </div>

        <section class="bar-card">
          <div class="bar-heading"><span><small>最近 6 个月费用</small><strong>¥ {{ money(months.at(-1)?.amountMinor ?? 0) }}</strong></span><span>{{ months.at(-1)?.label }}</span></div>
          <div class="bars">
            <span v-for="month in months" :key="month.key" :class="{ current: month === months.at(-1) }" :style="{ height: `${barHeight(month.amountMinor)}%` }"><i>{{ month.label }}</i></span>
          </div>
        </section>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { IonContent, IonPage } from '@ionic/vue';
import { consumptionUnitLabel, formatConsumption } from '../domain/calculations';
import { useMotoStore } from '../stores/motoStore';

const store = useMotoStore();
const vehicle = computed(() => store.currentVehicle);
const intervals = computed(() => store.intervals);
const unitLabel = computed(() => consumptionUnitLabel(vehicle.value?.consumptionUnit ?? 'L_PER_100KM'));
const displayValues = computed(() => intervals.value.map((item) => vehicle.value?.consumptionUnit === 'KM_PER_L' ? item.efficiencyKmPerLiter : item.consumptionLPer100Km));
const best = computed(() => displayValues.value.length ? (vehicle.value?.consumptionUnit === 'KM_PER_L' ? Math.max(...displayValues.value) : Math.min(...displayValues.value)) : null);
const worst = computed(() => displayValues.value.length ? (vehicle.value?.consumptionUnit === 'KM_PER_L' ? Math.min(...displayValues.value) : Math.max(...displayValues.value)) : null);
const totalLiters = computed(() => store.currentEntries.reduce((sum, entry) => sum + entry.litersMl / 1000, 0));
const totalAmountMinor = computed(() => store.currentEntries.reduce((sum, entry) => sum + (entry.totalAmountMinor ?? 0), 0));
const totalDistance = computed(() => intervals.value.reduce((sum, interval) => sum + interval.distanceKm, 0));
const chartPointList = computed(() => {
  const values = displayValues.value;
  if (values.length < 2) return [];
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  return values.map((value, index) => ({ x: 24 + (index / (values.length - 1)) * 282, y: 145 - ((value - min) / range) * 105 }));
});
const chartPoints = computed(() => chartPointList.value.map((point) => `${point.x},${point.y}`).join(' '));
const months = computed(() => {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    const key = `${date.getFullYear()}-${date.getMonth()}`;
    const amountMinor = store.currentEntries.filter((entry) => {
      const itemDate = new Date(entry.fueledAt);
      return itemDate.getFullYear() === date.getFullYear() && itemDate.getMonth() === date.getMonth();
    }).reduce((sum, entry) => sum + (entry.totalAmountMinor ?? 0), 0);
    return { key, label: `${date.getMonth() + 1}月`, amountMinor };
  });
});
const maxMonthAmount = computed(() => Math.max(...months.value.map((month) => month.amountMinor), 1));
function barHeight(amount: number): number { return Math.max(5, (amount / maxMonthAmount.value) * 88); }
function money(minor: number): string { return (minor / 100).toFixed(2); }
function shortDate(iso: string): string { const date = new Date(iso); return `${date.getMonth() + 1}/${date.getDate()}`; }
</script>

<style scoped>
.stats-shell { padding-top: calc(7px + env(safe-area-inset-top)); }
.unit-badge { padding: 7px 9px; border: 1px solid var(--mf-line); border-radius: 11px; color: var(--mf-muted); background: var(--mf-card); font-size: 9px; font-weight: 800; }
.chart-card, .bar-card { padding: 16px; border: 1px solid var(--mf-line); border-radius: 22px; background: var(--mf-card); }
.chart-heading, .bar-heading { display: flex; justify-content: space-between; align-items: flex-start; }.chart-heading small, .chart-heading strong, .bar-heading small, .bar-heading strong { display: block; }.chart-heading small, .bar-heading small { color: var(--mf-muted); font-size: 9px; }.chart-heading strong { margin-top: 4px; font-size: 25px; }.chart-heading em { color: var(--mf-muted); font-size: 8px; font-style: normal; }.interval-count { padding: 5px 7px; border-radius: 8px; color: var(--mf-green); background: var(--mf-green-soft); font-size: 8px; font-weight: 800; }
.chart-wrap { margin-top: 8px; }.chart-wrap svg { width: 100%; height: 180px; }.grid-line { stroke: var(--mf-line); stroke-width: 1; }.chart-line { fill: none; stroke: var(--mf-accent); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }.chart-dot { fill: var(--mf-card); stroke: var(--mf-accent); stroke-width: 2; }.chart-labels { display: flex; justify-content: space-between; margin: -15px 5px 0; color: var(--mf-muted); font-size: 8px; }.chart-empty { min-height: 165px; display: grid; place-items: center; color: var(--mf-muted); font-size: 10px; text-align: center; }.chart-footer { display: flex; justify-content: space-between; margin-top: 13px; color: var(--mf-muted); font-size: 8px; }
.summary-title { margin: 22px 2px 10px; font-size: 16px; }.summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; }.summary-grid article { padding: 14px; border: 1px solid var(--mf-line); border-radius: 17px; background: var(--mf-card); }.summary-grid small, .summary-grid strong, .summary-grid span { display: block; }.summary-grid small { color: var(--mf-muted); font-size: 8px; }.summary-grid strong { margin-top: 7px; font-size: 16px; }.summary-grid span { margin-top: 4px; color: var(--mf-muted); font-size: 7px; }
.bar-card { margin-top: 10px; }.bar-heading strong { margin-top: 4px; font-size: 19px; }.bar-heading > span:last-child { color: var(--mf-accent-dark); font-size: 9px; font-weight: 850; }.bars { height: 138px; display: flex; align-items: flex-end; justify-content: space-around; gap: 12px; padding: 18px 4px 22px; border-bottom: 1px solid var(--mf-line); }.bars > span { position: relative; flex: 1; max-width: 30px; border-radius: 7px 7px 2px 2px; background: #d8dbd6; }.bars > span.current { background: var(--mf-accent); }.bars i { position: absolute; top: calc(100% + 7px); left: 50%; transform: translateX(-50%); color: var(--mf-muted); font-size: 7px; font-style: normal; white-space: nowrap; }
</style>

