<template>
  <div class="user-register-page">
    <div class="register-card">
      <div class="register-header">
        <img class="logo" src="@/assets/logo.png" alt="Logo" />
        <h2 class="title">用户注册</h2>
        <p class="desc">AI 零代码生成平台 · 注册后即可开始生成应用</p>
      </div>

      <a-form
        :model="formState"
        name="register"
        autocomplete="off"
        size="large"
        @finish="handleRegister"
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
        <a-form-item name="checkPassword" :rules="[{ validator: validateCheckPassword }]">
          <a-input-password v-model:value="formState.checkPassword" placeholder="请再次输入密码">
            <template #prefix><LockOutlined /></template>
          </a-input-password>
        </a-form-item>
        <a-form-item>
          <a-button type="primary" html-type="submit" block :loading="loading">注册</a-button>
        </a-form-item>
      </a-form>

      <div class="tips">
        已有账号？
        <RouterLink to="/user/login">去登录</RouterLink>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { UserOutlined, LockOutlined } from '@ant-design/icons-vue'
import { register } from '@/api/userController'

const router = useRouter()

const loading = ref(false)

const formState = reactive({
  userAccount: '',
  userPassword: '',
  checkPassword: '',
})

// 确认密码校验
const validateCheckPassword = async (_rule, value) => {
  if (!value) {
    throw new Error('请再次输入密码')
  }
  if (value !== formState.userPassword) {
    throw new Error('两次输入的密码不一致')
  }
}

const handleRegister = async (values) => {
  loading.value = true
  try {
    const res = await register(values)
    if (res.data.code === 0) {
      message.success('注册成功，请登录')
      router.replace({
        path: '/user/login',
        query: { userAccount: values.userAccount },
      })
    } else {
      message.error('注册失败，' + (res.data.message || '请稍后重试'))
    }
  } catch {
    // 失败提示已由 Axios 响应拦截器统一弹出
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.user-register-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 128px);
  padding: 48px 24px;
  background: linear-gradient(135deg, #e6f4ff 0%, #f0f5ff 45%, #fafafa 100%);
  border-radius: 8px;
}

.register-card {
  width: 100%;
  max-width: 420px;
  padding: 40px 36px 24px;
  background: rgba(255, 255, 255, 0.85);
  backdrop-filter: blur(8px);
  border-radius: 16px;
  box-shadow: 0 12px 32px rgba(24, 144, 255, 0.12);
}

.register-header {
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
  .user-register-page {
    padding: 24px 16px;
  }

  .register-card {
    padding: 32px 20px 16px;
  }
}
</style>
