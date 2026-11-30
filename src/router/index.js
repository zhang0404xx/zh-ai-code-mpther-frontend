import { createRouter, createWebHistory } from 'vue-router'
import { message } from 'ant-design-vue'
import { useUserStore } from '@/stores/user'

const routes = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/pages/HomePage.vue'),
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/pages/admin/AdminPage.vue'),
  },
  {
    path: '/admin/user',
    name: 'adminUser',
    component: () => import('@/pages/admin/UserManagePage.vue'),
    meta: { requiresAdmin: true },
  },
  {
    path: '/admin/app',
    name: 'adminApp',
    component: () => import('@/pages/admin/AppManagePage.vue'),
    meta: { requiresAdmin: true },
  },
  {
    path: '/app/chat/:id',
    name: 'appChat',
    component: () => import('@/pages/app/AppChatPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/app/edit/:id',
    name: 'appEdit',
    component: () => import('@/pages/app/AppEditPage.vue'),
    meta: { requiresAuth: true },
  },
  {
    path: '/user',
    name: 'user',
    component: () => import('@/pages/user/UserPage.vue'),
  },
  {
    path: '/user/login',
    name: 'userLogin',
    component: () => import('@/pages/user/UserLoginPage.vue'),
  },
  {
    path: '/user/register',
    name: 'userRegister',
    component: () => import('@/pages/user/UserRegisterPage.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

// 权限校验：需要登录的路由先校验登录态，需要管理员的再校验角色
router.beforeEach(async (to) => {
  const needsAuth = to.meta.requiresAuth || to.meta.requiresAdmin
  if (!needsAuth) {
    return true
  }
  const userStore = useUserStore()
  if (!userStore.loginUser) {
    try {
      await userStore.fetchLoginUser()
    } catch {
      userStore.clearLoginUser()
    }
  }
  if (!userStore.loginUser) {
    message.warning('请先登录')
    return { path: '/user/login', query: { redirect: to.fullPath } }
  }
  if (to.meta.requiresAdmin && !userStore.isAdmin) {
    message.error('无权访问，仅管理员可访问该页面')
    return '/'
  }
  return true
})

export default router
