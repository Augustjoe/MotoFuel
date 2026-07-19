import { createRouter, createWebHistory } from '@ionic/vue-router';
import type { RouteRecordRaw } from 'vue-router';
import TabsPage from '../views/TabsPage.vue';
import HomePage from '../views/HomePage.vue';
import RecordsPage from '../views/RecordsPage.vue';
import StatsPage from '../views/StatsPage.vue';
import SettingsPage from '../views/SettingsPage.vue';
import AddFuelPage from '../views/AddFuelPage.vue';
import OnboardingPage from '../views/OnboardingPage.vue';

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/tabs/home' },
  { path: '/onboarding', component: OnboardingPage },
  { path: '/fuel/:id?', component: AddFuelPage },
  {
    path: '/tabs/',
    component: TabsPage,
    children: [
      { path: '', redirect: '/tabs/home' },
      { path: 'home', component: HomePage },
      { path: 'records', component: RecordsPage },
      { path: 'stats', component: StatsPage },
      { path: 'settings', component: SettingsPage },
    ],
  },
];

export default createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

