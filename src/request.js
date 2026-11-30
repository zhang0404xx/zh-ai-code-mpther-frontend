import axios from 'axios'
import { message } from 'ant-design-vue'

// 创建 Axios 实例
const myAxios = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 60000,
  withCredentials: true,
})

// 全局请求拦截器
myAxios.interceptors.request.use(
  (config) => {
    // 可在此处添加 token 等请求头
    return config
  },
  (error) => Promise.reject(error),
)

// 未登录处理：静默放行“获取当前登录用户”和登录页自身的请求，其余跳转登录页
const handleUnauthorized = (response) => {
  const url = response?.request?.responseURL || response?.config?.url || ''
  if (!url.includes('user/get/login') && !window.location.pathname.includes('/user/login')) {
    message.warning('请先登录')
    window.location.href = `/user/login?redirect=${window.location.href}`
  }
}

// 全局响应拦截器
myAxios.interceptors.response.use(
  (response) => {
    // 后端以 200 返回业务结果时，同样按 code 判断未登录
    if (response.data?.code === 40100) {
      handleUnauthorized(response)
    }
    return response
  },
  (error) => {
    const res = error.response
    // 可通过 skipErrorHandler: true 让调用方自行处理错误提示
    const skipErrorHandler = error.config?.skipErrorHandler
    // 后端业务异常（如用户名不合法、密码错误）会返回 400/401 等状态码，但 body 是统一结果结构
    if (res && res.data && res.data.code != null) {
      if (res.data.code === 40100) {
        handleUnauthorized(res)
      } else if (!skipErrorHandler) {
        message.error(res.data.message || '请求失败')
      }
      return Promise.reject(res.data)
    }
    if (!skipErrorHandler) {
      message.error('请求失败：' + (error.message || '网络异常'))
    }
    return Promise.reject(error)
  },
)

export default myAxios
