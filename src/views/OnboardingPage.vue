<template>
  <ion-page>
    <ion-content :fullscreen="true">
      <div class="onboarding-art" aria-hidden="true">
        <span class="sun"></span>
        <span class="road road-one"></span>
        <span class="road road-two"></span>
        <span class="bike">M</span>
      </div>
      <main class="onboarding-body">
        <span class="eyebrow">欢迎使用骑迹油耗</span>
        <h1>先认识一下<br />你的摩托车</h1>
        <p>车辆信息只保存在这台手机中，用于校验加油量和计算油耗。</p>

        <form class="form-card" @submit.prevent="submit">
          <label class="field">
            <span>车辆名称 <em>必填</em></span>
            <input v-model.trim="form.name" maxlength="30" placeholder="例如：我的 MT-03" />
          </label>

          <div class="two-fields">
            <label class="field">
              <span>品牌</span>
              <input v-model.trim="form.brand" maxlength="30" placeholder="Yamaha" />
            </label>
            <label class="field">
              <span>型号</span>
              <input v-model.trim="form.model" maxlength="40" placeholder="MT-03" />
            </label>
          </div>

          <div class="two-fields">
            <label class="field">
              <span>油箱容量 <em>必填</em></span>
              <div class="input-unit"><input v-model.number="form.tankCapacityLiters" type="number" inputmode="decimal" min="0.1" step="0.01" /><span>L</span></div>
            </label>
            <label class="field">
              <span>当前总里程 <em>必填</em></span>
              <div class="input-unit"><input v-model.number="form.baselineOdometerKm" type="number" inputmode="decimal" min="0" step="0.1" /><span>km</span></div>
            </label>
          </div>

          <label class="field">
            <span>常用燃油标号</span>
            <select v-model="form.defaultFuelGrade">
              <option value="92">92 号</option>
              <option value="95">95 号</option>
              <option value="98">98 号</option>
              <option value="其他">其他</option>
            </select>
          </label>

          <div v-if="error" class="error-banner">{{ error }}</div>
          <button class="solid-button" type="submit" :disabled="saving">
            {{ saving ? '正在创建…' : '开始使用' }}
          </button>
        </form>
      </main>
    </ion-content>
  </ion-page>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import { IonContent, IonPage } from '@ionic/vue';
import { useMotoStore } from '../stores/motoStore';

const store = useMotoStore();
const router = useRouter();
const saving = ref(false);
const error = ref('');
const form = reactive({
  name: '我的摩托车',
  brand: '',
  model: '',
  tankCapacityLiters: 14,
  baselineOdometerKm: 0,
  defaultFuelGrade: '95',
});

async function submit(): Promise<void> {
  error.value = '';
  if (!form.name) error.value = '请填写车辆名称';
  else if (!Number.isFinite(form.tankCapacityLiters) || form.tankCapacityLiters <= 0) error.value = '请填写正确的油箱容量';
  else if (!Number.isFinite(form.baselineOdometerKm) || form.baselineOdometerKm < 0) error.value = '请填写正确的当前总里程';
  if (error.value) return;

  saving.value = true;
  try {
    await store.createVehicle(form);
    await router.replace('/tabs/home');
  } catch (reason) {
    error.value = reason instanceof Error ? reason.message : '创建车辆失败，请重试';
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.onboarding-art { position: relative; height: 230px; overflow: hidden; background: var(--mf-ink); }
.sun { position: absolute; width: 92px; height: 92px; right: 47px; top: 53px; border-radius: 50%; background: var(--mf-accent); }
.road { position: absolute; height: 2px; background: rgba(255,255,255,.3); transform: rotate(-17deg); }
.road-one { width: 380px; left: -70px; top: 186px; }
.road-two { width: 340px; left: 170px; top: 151px; }
.bike { position: absolute; left: 72px; top: 113px; width: 82px; height: 58px; display: grid; place-items: center; border-radius: 19px 19px 7px 7px; color: #1f2926; background: white; font-size: 29px; font-style: italic; font-weight: 950; box-shadow: -20px 29px 0 -12px var(--mf-accent), 42px 29px 0 -12px var(--mf-accent); }
.onboarding-body { width: min(100%, 560px); margin: 0 auto; padding: 24px 19px 40px; }
.eyebrow { color: var(--mf-accent-dark); font-size: 11px; font-weight: 850; letter-spacing: .08em; }
h1 { margin: 8px 0; font-size: 34px; line-height: 1.04; letter-spacing: -.05em; }
.onboarding-body > p { margin: 0 0 18px; color: var(--mf-muted); font-size: 11px; line-height: 1.6; }
</style>

