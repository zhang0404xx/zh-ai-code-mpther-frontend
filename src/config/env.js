/**
 * 环境变量与地址工具
 */
import { CodeGenTypeEnum } from '@/utils/codeGenTypes'

// API 基础地址（与 request.js 保持一致，开发态走 Vite 代理）
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

// 静态资源地址
export const STATIC_BASE_URL = `${API_BASE_URL}/static`

/**
 * 获取静态资源预览 URL
 * 本地预览地址形如：/api/static/{codeGenType}_{appId}/
 */
export const getStaticPreviewUrl = (codeGenType, appId) => {
  const baseUrl = `${STATIC_BASE_URL}/${codeGenType}_${appId}/`
  // Vue 项目的浏览地址需要加 dist 后缀
  if (codeGenType === CodeGenTypeEnum.VUE_PROJECT) {
    return `${baseUrl}dist/index.html`
  }
  return baseUrl
}

/**
 * 获取已部署应用的访问 URL
 * 部署后地址形如：/api/static/deploy/{deployKey}/
 */
export const getDeployUrl = (deployKey) => `${STATIC_BASE_URL}/deploy/${deployKey}/`
