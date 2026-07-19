<template>
  <ion-page>
    <ion-tabs>
      <ion-router-outlet />
      <ion-tab-bar slot="bottom" class="main-tabs">
        <ion-tab-button tab="home" href="/tabs/home">
          <ion-icon :icon="homeOutline" />
          <ion-label>首页</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="records" href="/tabs/records">
          <ion-icon :icon="listOutline" />
          <ion-label>记录</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="add" href="/fuel" class="add-tab">
          <span class="add-orb"><ion-icon :icon="add" /></span>
          <ion-label>加油</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="stats" href="/tabs/stats">
          <ion-icon :icon="statsChartOutline" />
          <ion-label>统计</ion-label>
        </ion-tab-button>
        <ion-tab-button tab="settings" href="/tabs/settings">
          <ion-icon :icon="settingsOutline" />
          <ion-label>设置</ion-label>
        </ion-tab-button>
      </ion-tab-bar>
    </ion-tabs>
  </ion-page>
</template>

<script setup lang="ts">
import {
  IonIcon,
  IonLabel,
  IonPage,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/vue';
import { add, homeOutline, listOutline, settingsOutline, statsChartOutline } from 'ionicons/icons';
</script>

