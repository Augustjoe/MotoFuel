import { createApp } from 'vue';
import { createPinia } from 'pinia';
import { IonicVue } from '@ionic/vue';

import '@ionic/vue/css/core.css';
import '@ionic/vue/css/normalize.css';
import '@ionic/vue/css/structure.css';
import '@ionic/vue/css/typography.css';
import '@ionic/vue/css/padding.css';
import '@ionic/vue/css/flex-utils.css';

import App from './App.vue';
import router from './router';
import { useMotoStore } from './stores/motoStore';
import './theme.css';

const app = createApp(App);
const pinia = createPinia();

app.use(IonicVue, { mode: 'ios' });
app.use(pinia);
app.use(router);

const store = useMotoStore(pinia);
await store.initialize();
await router.isReady();

if (!store.currentVehicle && router.currentRoute.value.path !== '/onboarding') {
  await router.replace('/onboarding');
}

app.mount('#app');

