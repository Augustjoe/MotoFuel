<template>
  <ion-page>
    <ion-header class="ion-no-border">
      <ion-toolbar>
        <ion-buttons slot="start"><ion-back-button default-href="/tabs/home" text="" /></ion-buttons>
        <ion-title>{{ editing ? '编辑加油记录' : '添加加油记录' }}</ion-title>
      </ion-toolbar>
    </ion-header>
    <ion-content :fullscreen="true">
      <main v-if="vehicle" class="page-shell fuel-shell">
        <div class="vehicle-context">
          <span class="bike-badge">M</span>
          <span><small>记录到</small><strong>{{ vehicle.name }}</strong></span>
        </div>

        <form @submit.prevent="submit">
          <section class="form-card">
            <label class="field">
              <span>日期与时间 <em>必填</em></span>
              <input v-model="form.fueledAt" type="datetime-local" />
            </label>

            <label class="field odometer-field">
              <span>当前总里程 <em>必填</em></span>
              <div class="input-unit"><input v-model.number="form.odometerKm" type="number" inputmode="decimal" min="0" step="0.1" /><span>km</span></div>
              <p class="field-hint">最近记录：{{ store.lastOdometerKm.toFixed(1) }} km</p>
            </label>

            <div class="two-fields">
              <label class="field">
                <span>加油量 <em>必填</em></span>
                <div class="input-unit"><input v-model.number="form.liters" type="number" inputmode="decimal" min="0.01" step="0.01" /><span>L</span></div>
              </label>
              <label class="field">
                <span>总金额</span>
                <div class="input-unit prefix"><input v-model.number="form.totalAmount" type="number" inputmode="decimal" min="0" step="0.01" /><span>¥</span></div>
              </label>
            </div>

            <div class="price-row"><span>自动计算单价</span><strong>{{ unitPrice }}</strong></div>

            <label class="full-switch">
              <span><strong>这次是否加满？</strong><small>{{ form.isFullTank ? '加满后可能生成新的油耗结果' : '油量将在下一次加满时合并' }}</small></span>
              <input v-model="form.isFullTank" type="checkbox" role="switch" />
            </label>
          </section>

          <button class="more-button" type="button" @click="showMore = !showMore">
            <span>更多信息 <small>燃油标号、加油站、备注</small></span><span>{{ showMore ? '⌃' : '⌄' }}</span>
          </button>

          <section v-if="showMore" class="form-card more-card">
            <label class="field"><span>燃油标号</span><select v-model="form.fuelGrade"><option value="92">92 号</option><option value="95">95 号</option><option value="98">98 号</option><option value="其他">其他</option></select></label>
            <label class="field"><span>加油站</span><input v-model.trim="form.station" maxlength="60" placeholder="可选" /></label>
            <label class="field"><span>备注</span><textarea v-model.trim="form.note" maxlength="300" placeholder="例如：双人骑行、长途、高速路段"></textarea></label>
          </section>

          <div :class="['info-banner', { partial: !form.isFullTank }]">
            <strong>{{ form.isFullTank ? '✓' : 'i' }}</strong>
            <span v-if="form.isFullTank">保存后会按满箱法检查是否形成有效区间。</span>
            <span v-else>本次不会单独计算油耗，记录会在下一次加满时合并。</span>
          </div>

          <div v-if="warning" class="warning-banner">{{ warning }}</div>
          <div v-if="error" class="error-banner">{{ error }}</div>
          <button class="solid-button" type="submit" :disabled="saving">{{ saving ? '正在保存…' : (editing ? '保存修改' : '保存记录') }}</button>
          <button v-if="editing" class="delete-button" type="button" :disabled="saving" @click="remove">删除这条记录</button>
        </form>
      </main>
      <ion-toast :is-open="toastOpen" :message="toastMessage" :duration="2200" position="bottom" @did-dismiss="toastOpen = false" />
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  IonBackButton, IonButtons, IonContent, IonHeader, IonPage, IonTitle, IonToast, IonToolbar,
  onIonViewWillEnter,
} from '@ionic/vue';
import { useMotoStore } from '../stores/motoStore';

const store = useMotoStore();
const route = useRoute();
const router = useRouter();
const editingId = computed(() => typeof route.params.id === 'string' ? route.params.id : '');
const editingEntry = computed(() => store.fuelEntries.find((entry) => entry.id === editingId.value));
const editing = computed(() => Boolean(editingEntry.value));
const vehicle = computed(() => {
  const entry = editingEntry.value;
  return entry ? store.vehicles.find((item) => item.id === entry.vehicleId) ?? store.currentVehicle : store.currentVehicle;
});

function toLocalDateTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

const form = reactive({
  fueledAt: toLocalDateTime(),
  odometerKm: store.lastOdometerKm,
  liters: 0,
  totalAmount: null as number | null,
  isFullTank: true,
  fuelGrade: vehicle.value?.defaultFuelGrade ?? '95',
  station: '',
  note: '',
});
const showMore = ref(false);
const error = ref('');
const saving = ref(false);
const toastOpen = ref(false);
const toastMessage = ref('');

function resetForm(): void {
  const entry = editingEntry.value;
  form.fueledAt = toLocalDateTime(entry?.fueledAt);
  form.odometerKm = entry ? entry.odometerM / 1000 : store.lastOdometerKm;
  form.liters = entry ? entry.litersMl / 1000 : 0;
  form.totalAmount = entry?.totalAmountMinor === null || entry?.totalAmountMinor === undefined ? null : entry.totalAmountMinor / 100;
  form.isFullTank = entry?.isFullTank ?? true;
  form.fuelGrade = entry?.fuelGrade ?? vehicle.value?.defaultFuelGrade ?? '95';
  form.station = entry?.station ?? '';
  form.note = entry?.note ?? '';
  showMore.value = Boolean(entry?.station || entry?.note);
  error.value = '';
}

resetForm();
onIonViewWillEnter(resetForm);

const unitPrice = computed(() => {
  const liters = Number(form.liters);
  const amount = form.totalAmount === null ? NaN : Number(form.totalAmount);
  return liters > 0 && Number.isFinite(amount) ? `¥ ${(amount / liters).toFixed(2)} / L` : '--';
});
const warning = computed(() => {
  if (!vehicle.value || !Number.isFinite(Number(form.liters))) return '';
  if (Number(form.liters) * 1000 > vehicle.value.tankCapacityMl * 1.2) return `加油量明显超过油箱容量 ${(vehicle.value.tankCapacityMl / 1000).toFixed(1)} L，请检查。`;
  if (!editing.value && Number(form.odometerKm) < store.lastOdometerKm) return '当前里程低于最近记录，请检查是否输错。';
  return '';
});

async function submit(): Promise<void> {
  error.value = '';
  if (!vehicle.value) return;
  if (!form.fueledAt) error.value = '请选择加油日期与时间';
  else if (!Number.isFinite(Number(form.odometerKm)) || Number(form.odometerKm) < 0) error.value = '请输入正确的总里程';
  else if (!editing.value && Number(form.odometerKm) < store.lastOdometerKm) error.value = '当前里程不能低于最近记录；仪表归零功能将在后续版本提供';
  else if (!Number.isFinite(Number(form.liters)) || Number(form.liters) <= 0) error.value = '请输入正确的加油量';
  else if (form.totalAmount !== null && (!Number.isFinite(Number(form.totalAmount)) || Number(form.totalAmount) < 0)) error.value = '请输入正确的总金额，或将金额留空';
  if (error.value) return;

  saving.value = true;
  try {
    const normalizedAmount = form.totalAmount === null || String(form.totalAmount).trim() === ''
      ? null
      : Number(form.totalAmount);
    const saved = await store.saveFuel({
      id: editingId.value || undefined,
      vehicleId: vehicle.value.id,
      fueledAt: form.fueledAt,
      odometerKm: Number(form.odometerKm),
      liters: Number(form.liters),
      totalAmount: normalizedAmount,
      isFullTank: form.isFullTank,
      fuelGrade: form.fuelGrade,
      station: form.station,
      note: form.note,
    });
    const interval = store.intervalByEndEntryId.get(saved.id);
    toastMessage.value = interval ? `保存成功 · 本区间 ${interval.consumptionLPer100Km.toFixed(2)} L/100km` : '记录已保存';
    toastOpen.value = true;
    window.setTimeout(() => router.replace('/tabs/home'), 500);
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '保存失败，请重试';
  } finally {
    saving.value = false;
  }
}

async function remove(): Promise<void> {
  if (!editingId.value || !window.confirm('删除后，相邻油耗区间会重新计算。确定删除吗？')) return;
  saving.value = true;
  try {
    await store.deleteFuel(editingId.value);
    await router.replace('/tabs/records');
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.fuel-shell { padding-top: 5px; }
.vehicle-context { display: flex; align-items: center; gap: 10px; margin: 4px 2px 14px; }
.bike-badge { width: 35px; height: 35px; display: grid; place-items: center; border-radius: 11px; color: white; background: var(--mf-ink); font-style: italic; font-weight: 950; }
.vehicle-context small, .vehicle-context strong { display: block; }.vehicle-context small { color: var(--mf-muted); font-size: 9px; }.vehicle-context strong { margin-top: 2px; font-size: 12px; }
.odometer-field input { font-size: 23px; }
.price-row { display: flex; justify-content: space-between; margin: -2px 2px 14px; color: var(--mf-muted); font-size: 9px; }.price-row strong { color: var(--mf-ink); }
.full-switch { display: flex; align-items: center; justify-content: space-between; gap: 15px; padding-top: 14px; border-top: 1px solid var(--mf-line); }
.full-switch strong, .full-switch small { display: block; }.full-switch strong { font-size: 12px; }.full-switch small { margin-top: 4px; color: var(--mf-muted); font-size: 8px; }
.full-switch input { appearance: none; width: 49px; height: 29px; padding: 3px; border-radius: 99px; background: #c8cbc7; transition: .2s; }
.full-switch input::after { content: ''; display: block; width: 23px; height: 23px; border-radius: 50%; background: white; box-shadow: 0 2px 6px rgba(0,0,0,.18); transition: .2s; }
.full-switch input:checked { background: var(--mf-green); }.full-switch input:checked::after { transform: translateX(20px); }
.more-button { width: 100%; display: flex; align-items: center; justify-content: space-between; padding: 17px 3px 10px; border: 0; color: var(--mf-ink); background: none; font-size: 10px; font-weight: 800; }.more-button small { color: var(--mf-muted); font-weight: 500; }
.more-card { margin-bottom: 10px; }
.info-banner.partial { color: var(--mf-warning); background: #f5ead6; }
.warning-banner { margin: 12px 0; padding: 12px; border-radius: 15px; color: var(--mf-warning); background: #f5ead6; font-size: 10px; line-height: 1.5; }
.delete-button { width: 100%; min-height: 45px; margin-top: 10px; border: 1px solid #e4c6bb; border-radius: 14px; color: #ae4728; background: #fff8f5; font-size: 10px; font-weight: 800; }
</style>
