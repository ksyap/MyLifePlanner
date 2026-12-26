import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from '@/App.vue'
import router from '@/router'
import { initPlannerPersistence } from '@/services/storageCoordinator'
import '@/assets/main.css'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
initPlannerPersistence()
app.use(router)

app.mount('#app')
