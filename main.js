import App from './App'
import {
	createSSRApp
} from 'vue'
import { BASE_URL, API_CONFIG, CHAT_CONFIG, getFullImageUrl } from '@/config'

export function createApp() {
	const app = createSSRApp(App)

	// 挂载到全局属性
	app.config.globalProperties.$baseUrl = BASE_URL
	app.config.globalProperties.$apiConfig = API_CONFIG
	app.config.globalProperties.$chatConfig = CHAT_CONFIG
	app.config.globalProperties.$getFullImageUrl = getFullImageUrl

	return {
		app
	}
}