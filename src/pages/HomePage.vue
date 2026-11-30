<template>
  <div class="home-page">
    <div class="home-content">
      <!-- 顶部标题 + 提示词输入 -->
      <div class="hero">
        <h1 class="hero-title">AI 应用生成平台</h1>
        <p class="hero-subtitle">一句话轻松创建网站应用</p>

        <div class="prompt-card">
          <a-textarea
            v-model:value="prompt"
            placeholder="帮我创建个人博客网站"
            :rows="2"
            :maxlength="300"
            @keydown.enter.ctrl.exact.prevent="handleCreateApp"
          />
          <a-button class="send-btn" shape="circle" size="large" :loading="creating" @click="handleCreateApp">
            <template #icon><SendOutlined /></template>
          </a-button>
        </div>

        <div class="quick-prompts">
          <a-tag
            v-for="q in quickPrompts"
            :key="q.label"
            class="quick-chip"
            @click="quickSelect(q)"
          >
            {{ q.label }}
          </a-tag>
        </div>
      </div>

      <!-- 我的作品 -->
      <section class="section">
        <div class="section-header">
          <h2 class="section-title">我的作品</h2>
          <a-input-search
            v-if="userStore.isLoggedIn"
            v-model:value="myKeyword"
            placeholder="按名称搜索"
            allow-clear
            class="section-search"
            @search="searchMyApps"
            @change="(e) => { if (!e.target.value) searchMyApps() }"
          />
        </div>
        <template v-if="userStore.isLoggedIn">
          <div v-if="myList.length" class="app-grid">
            <AppCard
              v-for="app in myList"
              :key="app.id"
              :app="app"
              @view-chat="goChat"
              @view-work="openDeploy"
            />
          </div>
          <a-empty v-else-if="!myLoading" description="还没有作品，快去生成一个吧" />
          <div v-if="myTotal > myPageSize" class="pagination-wrap">
            <a-pagination
              v-model:current="myPageNum"
              v-model:pageSize="myPageSize"
              :total="myTotal"
              :page-size-options="['6', '12', '20']"
              show-size-changer
              show-total="(total) => `共 ${total} 个应用`"
              @change="loadMyApps"
            />
          </div>
        </template>
        <a-empty v-else description="登录后查看我的作品" />
      </section>

      <!-- 精选案例 -->
      <section class="section">
        <div class="section-header">
          <h2 class="section-title">精选案例</h2>
          <a-input-search
            v-if="userStore.isLoggedIn"
            v-model:value="goodKeyword"
            placeholder="按名称搜索"
            allow-clear
            class="section-search"
            @search="searchGoodApps"
            @change="(e) => { if (!e.target.value) searchGoodApps() }"
          />
        </div>
        <template v-if="userStore.isLoggedIn">
          <div v-if="goodList.length" class="app-grid">
            <AppCard
              v-for="app in goodList"
              :key="app.id"
              :app="app"
              featured
              @view-chat="goChat"
              @view-work="openDeploy"
            />
          </div>
          <a-empty v-else-if="!goodLoading" description="暂无精选案例" />
          <div v-if="goodTotal > goodPageSize" class="pagination-wrap">
            <a-pagination
              v-model:current="goodPageNum"
              v-model:pageSize="goodPageSize"
              :total="goodTotal"
              :page-size-options="['6', '12', '20']"
              show-size-changer
              show-total="(total) => `共 ${total} 个应用`"
              @change="loadGoodApps"
            />
          </div>
        </template>
        <a-empty v-else description="登录后查看精选案例" />
      </section>
    </div>
  </div>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { SendOutlined } from '@ant-design/icons-vue'
import { addApp, listMyAppVoByPage, listGoodAppVoByPage } from '@/api/appController'
import { useUserStore } from '@/stores/user'
import { getDeployUrl } from '@/config/env'
import AppCard from '@/components/AppCard.vue'

const router = useRouter()
const userStore = useUserStore()

const prompt = ref('')
const creating = ref(false)

// 快捷提示词：展示简短标签，点击后填入完整需求描述
const quickPrompts = [
  {
    label: '个人博客',
    prompt:
      '帮我创建一个简约清爽的个人博客网站，包含首页文章列表、文章详情页、分类标签、归档和关于我页面，支持夜间模式切换，采用蓝白配色，顶部导航固定，布局适配手机端。',
  },
  {
    label: '企业官网',
    prompt:
      '帮我创建一个科技公司官网，包含首页 Banner、公司介绍、产品服务、新闻动态、合作伙伴和联系我们等板块，采用深蓝渐变主色调，配合滚动淡入动画，整体风格专业大气，适配移动端。',
  },
  {
    label: '在线商城',
    prompt:
      '帮我创建一个在线商城网站，包含商品列表、分类筛选、搜索排序、商品详情、购物车和下单结算流程，使用清新的橙色主色调和卡片式布局，商品卡片支持悬停放大效果，适配手机端。',
  },
  {
    label: '数据大屏',
    prompt:
      '帮我创建一个数据可视化监控大屏，包含销售额、订单量、用户增长等核心指标卡片，以及折线图、柱状图和饼图展示趋势与占比，采用深色科技风配色，页面自适应铺满全屏。',
  },
]
const quickSelect = (item) => { prompt.value = item.prompt }

const myList = ref([])
const myTotal = ref(0)
const myPageNum = ref(1)
const myPageSize = ref(6)
const myKeyword = ref('')
const myLoading = ref(false)

const goodList = ref([])
const goodTotal = ref(0)
const goodPageNum = ref(1)
const goodPageSize = ref(6)
const goodKeyword = ref('')
const goodLoading = ref(false)

const handleCreateApp = async () => {
  if (!userStore.isLoggedIn) {
    router.push({ path: '/user/login', query: { redirect: '/' } })
    return
  }
  const value = prompt.value.trim()
  if (!value) {
    message.warning('请先输入应用描述')
    return
  }
  creating.value = true
  try {
    const res = await addApp({ initPrompt: value })
    if (res.data.code === 0 && res.data.data) {
      message.success('应用已创建，正在跳转...')
      router.push(`/app/chat/${res.data.data}`)
    } else {
      message.error(res.data.message || '创建失败')
    }
  } catch {
    // 错误提示已由拦截器统一处理
  } finally {
    creating.value = false
  }
}

const loadMyApps = async () => {
  myLoading.value = true
  try {
    const res = await listMyAppVoByPage({
      pageNum: myPageNum.value,
      pageSize: myPageSize.value,
      appName: myKeyword.value.trim() || undefined,
    })
    if (res.data.code === 0) {
      myList.value = res.data.data?.list || []
      myTotal.value = res.data.data?.total || 0
    }
  } catch {
    myList.value = []
    myTotal.value = 0
  } finally {
    myLoading.value = false
  }
}

const loadGoodApps = async () => {
  goodLoading.value = true
  try {
    const res = await listGoodAppVoByPage({
      pageNum: goodPageNum.value,
      pageSize: goodPageSize.value,
      appName: goodKeyword.value.trim() || undefined,
    })
    if (res.data.code === 0) {
      goodList.value = res.data.data?.list || []
      goodTotal.value = res.data.data?.total || 0
    }
  } catch {
    goodList.value = []
    goodTotal.value = 0
  } finally {
    goodLoading.value = false
  }
}

const searchMyApps = () => {
  myPageNum.value = 1
  loadMyApps()
}

const searchGoodApps = () => {
  goodPageNum.value = 1
  loadGoodApps()
}

const goChat = (appId) => router.push(`/app/chat/${appId}`)
const openDeploy = (app) => {
  if (app?.deployKey) window.open(getDeployUrl(app.deployKey), '_blank')
}

onMounted(() => {
  if (userStore.isLoggedIn) {
    loadMyApps()
    loadGoodApps()
  }
})

// 登录状态变化时（例如登录后回到首页）重新加载列表
watch(() => userStore.isLoggedIn, (logged) => {
  if (logged) {
    loadMyApps()
    loadGoodApps()
  }
})
</script>

<style scoped>
/* 全宽科技感渐变背景 */
.home-page {
  position: relative;
  width: 100%;
  min-height: calc(100vh - 64px);
  margin-bottom: -64px; /* 抵消 BasicLayout 为固定 footer 预留的底部内边距 */
  overflow: hidden;
  background: #070b1d;
}

/* 渐变光晕 */
.home-page::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(900px 520px at 12% -10%, rgba(99, 102, 241, 0.55), transparent 60%),
    radial-gradient(760px 480px at 88% 2%, rgba(34, 211, 238, 0.32), transparent 62%),
    radial-gradient(900px 620px at 50% 110%, rgba(168, 85, 247, 0.36), transparent 65%),
    linear-gradient(155deg, #070b1d 0%, #131a3f 46%, #1a1040 100%);
  pointer-events: none;
}

/* 科技网格 */
.home-page::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(148, 163, 255, 0.08) 1px, transparent 1px),
    linear-gradient(90deg, rgba(148, 163, 255, 0.08) 1px, transparent 1px);
  background-size: 46px 46px;
  -webkit-mask-image: radial-gradient(ellipse 80% 70% at 50% 0%, #000 25%, transparent 78%);
  mask-image: radial-gradient(ellipse 80% 70% at 50% 0%, #000 25%, transparent 78%);
  pointer-events: none;
}

.home-content {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 24px 96px;
}

.hero {
  text-align: center;
  padding: 72px 0 56px;
}

/* SLOGAN 无任何背景，直接躺在渐变页面上 */
.hero-title {
  font-size: 52px;
  font-weight: 800;
  letter-spacing: 2px;
  color: #fff;
  margin: 0 0 16px;
  text-shadow: 0 0 32px rgba(129, 140, 248, 0.45);
}

.hero-subtitle {
  font-size: 18px;
  color: rgba(226, 232, 240, 0.78);
  margin: 0 0 36px;
}

/* 输入区域：无边框毛玻璃卡片 */
.prompt-card {
  display: flex;
  align-items: flex-end;
  gap: 12px;
  max-width: 760px;
  margin: 0 auto;
  padding: 16px 16px 16px 22px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(18px);
  box-shadow: 0 18px 48px rgba(2, 6, 23, 0.4);
}

.prompt-card :deep(.ant-input) {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  resize: none;
  font-size: 16px;
  line-height: 1.6;
  color: #fff;
  padding: 6px 0;
}
.prompt-card :deep(.ant-input::placeholder) {
  color: rgba(255, 255, 255, 0.5);
}
.prompt-card :deep(.ant-input:focus),
.prompt-card :deep(.ant-input-focused) {
  border: none !important;
  box-shadow: none !important;
}

.send-btn {
  flex-shrink: 0;
  border: none;
  background: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
  box-shadow: 0 6px 20px rgba(99, 102, 241, 0.5);
}
.send-btn:hover {
  background: linear-gradient(135deg, #7c7ff5 0%, #b96ef9 100%) !important;
}
.send-btn :deep(.anticon) {
  font-size: 18px;
}

/* 快捷提示词标签 */
.quick-prompts {
  display: flex;
  justify-content: center;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 24px;
}
.quick-chip {
  margin: 0;
  padding: 6px 20px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(255, 255, 255, 0.08);
  color: rgba(255, 255, 255, 0.85);
  cursor: pointer;
  font-size: 13px;
  transition: all 0.2s;
}
.quick-chip:hover {
  background: rgba(255, 255, 255, 0.18);
  border-color: rgba(165, 180, 252, 0.8);
  color: #fff;
  transform: translateY(-1px);
}

/* 内容区块：浅色卡片衬托深色背景 */
.section {
  margin-bottom: 28px;
  padding: 24px 28px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.97);
  box-shadow: 0 18px 50px rgba(2, 6, 23, 0.28);
}

.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  gap: 16px;
  flex-wrap: wrap;
}

.section-title {
  font-size: 22px;
  font-weight: 700;
  color: #1a1a1a;
  margin: 0;
}

.section-search {
  width: 240px;
}

.app-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 20px;
}

.pagination-wrap {
  margin-top: 24px;
  display: flex;
  justify-content: center;
}

@media (max-width: 992px) {
  .app-grid { grid-template-columns: repeat(2, 1fr); }
}
@media (max-width: 576px) {
  .hero { padding: 48px 0 40px; }
  .hero-title { font-size: 34px; }
  .hero-subtitle { font-size: 15px; }
  .prompt-card { padding: 12px 12px 12px 16px; }
  .section { padding: 20px; }
  .app-grid { grid-template-columns: 1fr; }
  .section-search { width: 100%; }
}
</style>
