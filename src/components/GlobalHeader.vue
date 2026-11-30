<template>
  <a-layout-header class="header">
    <a-row :wrap="false" align="middle">
      <!-- 左侧：Logo 和网站标题 -->
      <a-col flex="220px">
        <RouterLink to="/">
          <div class="header-left">
            <img class="logo" src="@/assets/logo.png" alt="Logo" />
            <h1 class="site-title">AI 零代码生成平台</h1>
          </div>
        </RouterLink>
      </a-col>
      <!-- 中间：导航菜单 -->
      <a-col flex="auto">
        <a-menu
          v-model:selectedKeys="selectedKeys"
          mode="horizontal"
          :items="menuItems"
          @click="handleMenuClick"
        />
      </a-col>
      <!-- 右侧：已登录展示头像和昵称，未登录展示登录按钮 -->
      <a-col>
        <div class="user-login-status">
          <a-dropdown v-if="userStore.loginUser" placement="bottomRight" trigger="click">
            <div class="user-info">
              <a-avatar :src="userStore.loginUser.userAvatar" :size="32">
                {{ userStore.loginUser.userName?.charAt(0) }}
              </a-avatar>
              <span class="user-name">{{ userStore.loginUser.userName }}</span>
            </div>
            <template #overlay>
              <a-menu @click="handleUserMenuClick">
                <a-menu-item key="logout">
                  <LogoutOutlined />
                  退出登录
                </a-menu-item>
              </a-menu>
            </template>
          </a-dropdown>
          <a-button v-else type="primary" @click="handleLogin">登录</a-button>
        </div>
      </a-col>
    </a-row>
  </a-layout-header>
</template>

<script setup>
import { computed, h, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { HomeOutlined, LogoutOutlined } from '@ant-design/icons-vue'
import { logout } from '@/api/userController'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

// 页面加载时获取当前登录用户
onMounted(() => {
  userStore.fetchLoginUser().catch(() => {})
})

// 跳转登录页，并记录来源页面用于登录后回跳
const handleLogin = () => {
  router.push({
    path: '/user/login',
    query: { redirect: router.currentRoute.value.fullPath },
  })
}

// 用户下拉菜单
const handleUserMenuClick = ({ key }) => {
  if (key === 'logout') {
    handleLogout()
  }
}

// 退出登录：无论后端是否成功，都清理本地登录态并跳转登录页
const handleLogout = async () => {
  try {
    await logout({ skipErrorHandler: true })
  } catch {
    // 会话已失效时后端返回 10003 用户未登录，忽略即可
  }
  userStore.clearLoginUser()
  message.success('已退出登录')
  router.replace('/user/login')
}

// 当前选中菜单
const selectedKeys = ref(['/'])
// 监听路由变化，同步菜单选中状态
router.afterEach((to) => {
  selectedKeys.value = [to.path]
})

// 菜单配置项（可通过修改此数组配置菜单）
const menuItems = computed(() => {
  const items = [
    {
      key: '/',
      icon: () => h(HomeOutlined),
      label: '主页',
      title: '主页',
    },
    {
      key: 'codefather',
      label: h('a', { href: 'https://www.codefather.cn', target: '_blank' }, '编程导航'),
      title: '编程导航',
    },
  ]
  // 仅管理员展示用户管理、应用管理入口
  if (userStore.isAdmin) {
    items.push({
      key: '/admin/user',
      label: '用户管理',
      title: '用户管理',
    })
    items.push({
      key: '/admin/app',
      label: '应用管理',
      title: '应用管理',
    })
  }
  return items
})

// 菜单点击跳转
const handleMenuClick = ({ key }) => {
  if (key.startsWith('/')) {
    router.push(key)
  }
}
</script>

<style scoped>
.header {
  background: #fff;
  padding: 0 24px;
  position: sticky;
  top: 0;
  z-index: 100;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.logo {
  height: 40px;
  width: 40px;
}

.site-title {
  margin: 0;
  font-size: 18px;
  color: #1890ff;
  white-space: nowrap;
}

.ant-menu-horizontal {
  border-bottom: none !important;
}

.user-login-status {
  display: flex;
  align-items: center;
  justify-content: flex-end;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
}

.user-name {
  font-size: 14px;
  color: #333;
  white-space: nowrap;
}

/* 响应式：小屏幕隐藏标题文字，仅保留 logo */
@media (max-width: 768px) {
  .site-title {
    display: none;
  }

  .user-name {
    display: none;
  }

  .header {
    padding: 0 12px;
  }
}
</style>
