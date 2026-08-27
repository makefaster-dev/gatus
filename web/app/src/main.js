import { createApp } from 'vue'
import App from './App.vue'
import './index.css'
import router from './router'

// Give the static document shell one painted frame before mounting, so the
// header and heading are visible while the app renders its first frame.
// Double rAF: the first fires before paint, the second after the shell painted.
const app = createApp(App).use(router)
requestAnimationFrame(() => requestAnimationFrame(() => app.mount('#app')))
