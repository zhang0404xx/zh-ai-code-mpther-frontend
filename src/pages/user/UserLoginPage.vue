<template>
  <div class="user-login-page">
    <div class="login-card">
      <div class="login-header">
        <img class="logo" src="@/assets/logo.png" alt="Logo" />
        <h2 class="title">用户登录</h2>
        <p class="desc">AI 零代码生成平台 · 不写一行代码，生成完整应用</p>
      </div>

      <a-form
        :model="formState"
        name="login"
        autocomplete="off"
        size="large"
        @finish="handleLogin"
      >
        <a-form-item name="userAccount" :rules="[{ required: true, message: '请输入账号' }]">
          <a-input v-model:value="formState.userAccount" placeholder="请输入账号" allow-clear>
            <template #prefix><UserOutlined /></template>
          </a-input>
        </a-form-item>
        <a-form-item
          name="userPassword"
          :rules="[
            { required: true, message: '请输入密码' },
            { min: 8, message: '密码长度不能小于 8 位' },
          ]"
        >
          <a-input-password v-model:value="formState.userPassword" placeholder="请输入密码">
            <template #prefix><LockOutlined /></template>
          </a-input-password>
        </a-form-item>
        <a-form-item>
          <a-button type="primary" html-type="submit" block :loading="loading">登录</a-button>
        </a-form-item>
      </a-form>

      <div class="tips">
        没有账号？
        <RouterLink to="/user/register">去注册</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { UserOutlined, LockOutlined } from '@ant-design/icons-vue'
import { login } from '@/api/userController'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const loading = ref(false)

const formState = reactive({
  // 注册成功跳转过来时自动带上账号
  userAccount: typeof route.query.userAccount === 'string' ? route.query.userAccount : '',
  userPassword: '',
})

const handleLogin = async (values) => {
  loading.value = true
  try {
    const res = await login(values)
    if (res.data.code === 0 && res.data.data) {
      // 登录成功，保存登录态
      userStore.setLoginUser(res.data.data)
      message.success('登录成功')
      // 有 redirect 参数则回到来源页，否则回首页
      const redirect = route.query.redirect
      router.replace(typeof redirect === 'string' ? redirect : '/')
    } else {
      message.error('登录失败，' + (res.data.message || '请检查账号密码'))
    }
  } catch {
    // 失败提示已由 Axios 响应拦截器统一弹出
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.user-login-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 128px);
  padding: 48px 24px;
  background: linear-gradient(135deg, #e6f4ff 0%, #f0f5ff 45%, #fafafa 100%);
  border-radius: 8px;
}

.login-card {
  width: 100%;
  max-width: 420px;
  padding: 40px 36px 24px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(8px);
  border-radius: 16px;
  box-shadow: 0 12px 32px rgba(24, 144, 255, 0.12);
}

.login-header {
  text-align: center;
  margin-bottom: 28px;
}

.logo {
  width: 56px;
  height: 56px;
  margin-bottom: 12px;
}

.title {
  margin: 0 0 8px;
  font-size: 22px;
  font-weight: 600;
  color: #1f1f1f;
}

.desc {
  margin: 0;
  font-size: 13px;
  color: #8c8c8c;
}

.tips {
  text-align: center;
  font-size: 13px;
  color: #8c8c8c;
}

@media (max-width: 768px) {
  .user-login-page {
    padding: 24px 16px;
  }

  .login-card {
    padding: 32px 20px 16px;
  }
}
</style>
