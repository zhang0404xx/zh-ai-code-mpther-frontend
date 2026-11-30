import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { getLoginUser } from '@/api/userController'

/**
 * 登录用户全局状态
 * 用法：const userStore = useUserStore()
 */
export const useUserStore = defineStore('user', () => {
  // 当前登录用户，未登录为 null
  const loginUser = ref(null)

  // 是否已登录
  const isLoggedIn = computed(() => !!loginUser.value)

  // 是否管理员
  const isAdmin = computed(() => loginUser.value?.userRole === 'admin')

  // 设置登录用户
  const setLoginUser = (user) => {
    loginUser.value = user
  }

  // 从后端获取当前登录用户信息
  const fetchLoginUser = async () => {
    const res = await getLoginUser()
    if (res.data.code === 0 && res.data.data) {
      loginUser.value = res.data.data
    } else {
      loginUser.value = null
    }
    return loginUser.value
  }

  // 清空登录态
  const clearLoginUser = () => {
    loginUser.value = null
  }

  return { loginUser, isLoggedIn, isAdmin, setLoginUser, fetchLoginUser, clearLoginUser }
})
