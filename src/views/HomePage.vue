<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <main v-if="vehicle" class="page-shell home-shell">
        <header class="vehicle-header">
          <div class="vehicle-identity">
            <span class="bike-badge">M</span>
            <span><small>当前车辆</small><strong>{{ vehicle.name }}</strong></span>
          </div>
          <select v-if="store.vehicles.length > 1" :value="vehicle.id" @change="changeVehicle">
            <option v-for="item in store.vehicles" :key="item.id" :value="item.id">{{ item.name }}</option>
          </select>
          <span v-else class="privacy-badge">本地存储</span>
        </header>

        <section class="hero-card">
          <div class="hero-heading"><span>最近一次油耗</span><span v-if="latest" class="good-pill">{{ latest.isSuspicious ? '建议检查' : '状态正常' }}</span></div>
          <div class="hero-value">
            <strong>{{ formatConsumption(latest?.consumptionLPer100Km ?? null, vehicle.consumptionUnit) }}</strong>
            <span>{{ unitLabel }}</span>
          </div>
          <p v-if="latest">区间 {{ latest.distanceKm.toFixed(1) }} km<span v-if="latest.partialFillCount"> · 包含 {{ latest.partialFillCount }} 次未加满</span></p>
          <p v-else>完成两次“已加满”记录后生成结果</p>
          <div class="hero-divider"></div>
          <div class="hero-meta">
            <span><small>长期平均</small><strong>{{ formatConsumption(store.averageConsumption, vehicle.consumptionUnit) }} {{ unitLabel }}</strong></span>
            <span><small>有效区间</small><strong>{{ store.intervals.length }} 次</strong></span>
          </div>
        </section>

        <div class="metrics-grid">
          <article><span class="metric-icon orange">¥</span><small>本月费用</small><strong>¥ {{ money(store.currentMonthAmountMinor) }}</strong><em>{{ monthEntryCount }} 次加油</em></article>
          <article><span class="metric-icon green">↗</span><small>每公里成本</small><strong>{{ store.averageCostPerKmMinor === null ? '--' : `¥ ${(store.averageCostPerKmMinor / 100).toFixed(2)}` }}</strong><em>有效满箱区间</em></article>
        </div>

        <button class="add-fuel-card" @click="router.push('/fuel')">
          <span class="plus">＋</span>
          <span><strong>记录加油</strong><small>里程、油量和金额</small></span>
          <span>→</span>
        </button>

        <div class="section-heading"><h2>最近记录</h2><button @click="router.push('/tabs/records')">查看全部</button></div>

        <div v-if="store.currentEntries.length" class="recent-list">
          <button v-for="entry in store.currentEntries.slice(0, 3)" :key="entry.id" class="record-card" @click="router.push(`/fuel/${entry.id}`)">
            <span class="date-box"><strong>{{ day(entry.fueledAt) }}</strong><small>{{ month(entry.fueledAt) }}月</small></span>
            <span class="record-main"><strong>{{ (entry.odometerM / 1000).toFixed(1) }} km</strong><small>{{ (entry.litersMl / 1000).toFixed(2) }} L · {{ entry.totalAmountMinor === null ? '未记金额' : `¥${money(entry.totalAmountMinor)}` }}</small></span>
            <span v-if="store.intervalByEndEntryId.get(entry.id)" class="record-result"><strong>{{ formatConsumption(store.intervalByEndEntryId.get(entry.id)?.consumptionLPer100Km ?? null, vehicle.consumptionUnit) }}</strong><small>{{ unitLabel }}</small></span>
            <span v-else class="record-result pending"><strong>{{ entry.isFullTank ? '起点' : '待合并' }}</strong><small>{{ entry.isFullTank ? '等待下次加满' : '未加满' }}</small></span>
          </button>
        </div>
        <div v-else class="empty-state"><strong>还没有加油记录</strong><span>记录第一次加满，建立油耗计算起点。</span></div>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonPage } from '@ionic/vue';
import { consumptionUnitLabel, formatConsumption } from '../domain/calculations';
import { useMotoStore } from '../stores/motoStore';

const store = useMotoStore();
const router = useRouter();
const vehicle = computed(() => store.currentVehicle);
const latest = computed(() => store.latestInterval);
const unitLabel = computed(() => vehicle.value ? consumptionUnitLabel(vehicle.value.consumptionUnit) : 'L/100km');
const monthEntryCount = computed(() => {
  const now = new Date();
  return store.currentEntries.filter((entry) => {
    const date = new Date(entry.fueledAt);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  }).length;
});

function money(minor: number): string { return (minor / 100).toFixed(2); }
function day(date: string): string { return new Date(date).getDate().toString().padStart(2, '0'); }
function month(date: string): number { return new Date(date).getMonth() + 1; }
function changeVehicle(event: Event): void { store.selectVehicle((event.target as HTMLSelectElement).value); }
</script>

<style scoped>
.home-shell { padding-top: calc(12px + env(safe-area-inset-top)); }
.vehicle-header { display: flex; align-items: center; justify-content: space-between; margin: 3px 1px 15px; }
.vehicle-identity { display: flex; align-items: center; gap: 10px; }
.bike-badge { width: 39px; height: 39px; display: grid; place-items: center; border-radius: 13px; color: white; background: var(--mf-ink); font-weight: 950; font-style: italic; }
.vehicle-identity small, .vehicle-identity strong { display: block; }
.vehicle-identity small { color: var(--mf-muted); font-size: 9px; }
.vehicle-identity strong { margin-top: 3px; font-size: 14px; }
.vehicle-header select { max-width: 130px; border: 1px solid var(--mf-line); border-radius: 12px; padding: 8px; color: var(--mf-ink); background: var(--mf-card); font-size: 10px; }
.privacy-badge { padding: 6px 9px; border-radius: 999px; color: var(--mf-green); background: var(--mf-green-soft); font-size: 9px; font-weight: 800; }
.hero-card { padding: 19px; border-radius: 24px; color: white; background: #1f2926; box-shadow: 0 13px 28px rgba(31,41,38,.14); }
.hero-heading { display: flex; justify-content: space-between; color: #c5ceca; font-size: 11px; }
.good-pill { padding: 5px 8px; border-radius: 999px; color: var(--mf-green); background: var(--mf-green-soft); font-size: 9px; font-weight: 800; }
.hero-value { display: flex; align-items: baseline; gap: 8px; margin-top: 8px; }
.hero-value strong { font-size: 50px; line-height: 1; letter-spacing: -.055em; }
.hero-value span { color: #cbd2ce; font-size: 11px; }
.hero-card > p { margin: 8px 0 0; color: #cbd2ce; font-size: 10px; }
.hero-divider { height: 1px; margin: 18px 0 14px; background: rgba(255,255,255,.12); }
.hero-meta { display: grid; grid-template-columns: 1fr 1fr; }
.hero-meta small, .hero-meta strong { display: block; }
.hero-meta small { color: #aeb8b3; font-size: 9px; }
.hero-meta strong { margin-top: 4px; font-size: 11px; }
.metrics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 11px; }
.metrics-grid article { position: relative; min-height: 113px; padding: 14px; border: 1px solid var(--mf-line); border-radius: 19px; background: var(--mf-card); }
.metrics-grid small, .metrics-grid strong, .metrics-grid em { display: block; }
.metrics-grid small { color: var(--mf-muted); font-size: 9px; }
.metrics-grid strong { margin-top: 9px; font-size: 19px; letter-spacing: -.03em; }
.metrics-grid em { margin-top: 5px; color: var(--mf-muted); font-size: 8px; font-style: normal; }
.metric-icon { position: absolute; right: 12px; top: 11px; width: 27px; height: 27px; display: grid; place-items: center; border-radius: 9px; font-size: 11px; font-weight: 900; }
.metric-icon.orange { color: var(--mf-accent-dark); background: var(--mf-accent-soft); }
.metric-icon.green { color: var(--mf-green); background: var(--mf-green-soft); }
.add-fuel-card { width: 100%; min-height: 68px; display: grid; grid-template-columns: 39px 1fr auto; align-items: center; gap: 10px; margin-top: 11px; padding: 10px 14px; border: 0; border-radius: 19px; color: white; background: var(--mf-accent); text-align: left; box-shadow: 0 9px 20px rgba(221,112,64,.2); }
.add-fuel-card .plus { width: 36px; height: 36px; display: grid; place-items: center; border-radius: 12px; background: rgba(255,255,255,.18); font-size: 24px; }
.add-fuel-card strong, .add-fuel-card small { display: block; }
.add-fuel-card strong { font-size: 14px; }
.add-fuel-card small { margin-top: 3px; color: #ffe8dc; font-size: 9px; }
.recent-list { display: grid; gap: 8px; }
.record-card { width: 100%; display: grid; grid-template-columns: 39px 1fr auto; align-items: center; gap: 10px; padding: 10px; border: 1px solid var(--mf-line); border-radius: 16px; color: var(--mf-ink); background: var(--mf-card); text-align: left; }
.date-box { width: 37px; height: 43px; display: grid; place-content: center; border-radius: 11px; background: var(--mf-bg); text-align: center; }
.date-box strong, .date-box small, .record-main strong, .record-main small, .record-result strong, .record-result small { display: block; }
.date-box strong { font-size: 15px; }.date-box small { color: var(--mf-muted); font-size: 8px; }
.record-main strong { font-size: 11px; }.record-main small { margin-top: 4px; color: var(--mf-muted); font-size: 8px; }
.record-result { text-align: right; }.record-result strong { color: var(--mf-green); font-size: 12px; }.record-result small { margin-top: 3px; color: var(--mf-muted); font-size: 7px; }
.record-result.pending strong { color: var(--mf-warning); font-size: 9px; }
</style>

