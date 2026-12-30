import axios from 'axios'
import { staticPagesAdapter } from './staticAdapter'

const isStaticPages = import.meta.env.VITE_STATIC_PAGES === 'true' && !import.meta.env.VITE_API_BASE_URL

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 20000,
  ...(isStaticPages ? { adapter: staticPagesAdapter } : {}),
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('vq_access_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

let isRefreshing = false
let queue: Array<(token: string | null) => void> = []

api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (isStaticPages) return Promise.reject(err)
    const original = err.config
    if (err.response?.status === 401 && !original?._retry && !original?.url?.includes('/auth/login') && !original?.url?.includes('/auth/refresh')) {
      const refreshToken = localStorage.getItem('vq_refresh_token')
      if (!refreshToken) return Promise.reject(err)

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push((token) => {
            if (!token) return reject(err)
            original.headers.Authorization = `Bearer ${token}`
            resolve(api(original))
          })
        })
      }
      original._retry = true
      isRefreshing = true
      try {
        const { data } = await axios.post(`${api.defaults.baseURL}/auth/refresh`, { refreshToken })
        localStorage.setItem('vq_access_token', data.accessToken)
        localStorage.setItem('vq_refresh_token', data.refreshToken)
        localStorage.setItem('vq_user', JSON.stringify(data.user))
        queue.forEach((cb) => cb(data.accessToken))
        queue = []
        original.headers.Authorization = `Bearer ${data.accessToken}`
        return api(original)
      } catch {
        queue.forEach((cb) => cb(null))
        queue = []
        localStorage.removeItem('vq_access_token')
        localStorage.removeItem('vq_refresh_token')
        localStorage.removeItem('vq_user')
        return Promise.reject(err)
      } finally {
        isRefreshing = false
      }
    }
    return Promise.reject(err)
  }
)

export default api
