<template>
  <div class="app-chat-page" v-if="appInfo">
    <!-- 顶部栏 -->
    <div class="chat-header">
      <div class="chat-header-left">
        <h2 class="app-name">{{ appInfo.appName || '未命名应用' }}</h2>
        <a-tag color="blue">{{ formatCodeGenType(appInfo.codeGenType) }}</a-tag>
      </div>
      <div class="chat-header-right">
        <a-space>
          <a-button v-if="appInfo.deployKey" type="default" @click="viewDeployedWork">
            查看作品
          </a-button>
          <a-button @click="detailVisible = true">应用详情</a-button>
          <a-button type="primary" :loading="deploying" :disabled="!isOwner" @click="handleDeploy">
            部署应用
          </a-button>
        </a-space>
      </div>
    </div>

    <!-- 核心内容：左对话 + 右预览 -->
    <div class="chat-body">
      <!-- 左侧对话区 -->
      <div class="chat-panel">
        <div ref="messagesRef" class="messages">
          <div v-if="!messages.length && !generating" class="empty-tip">
            <a-empty description="输入消息开始生成你的网站应用" />
          </div>
          <div
            v-for="(msg, idx) in messages"
            :key="idx"
            class="message-row"
            :class="msg.role === 'user' ? 'is-user' : 'is-ai'"
          >
            <div class="message-bubble" :class="msg.role">
              <MarkdownRenderer v-if="msg.role === 'assistant'" :content="msg.content || '思考中...'" />
              <div v-else class="user-text">{{ msg.content }}</div>
            </div>
          </div>
        </div>
        <div class="input-area">
          <a-textarea
            v-model:value="input"
            :rows="2"
            :disabled="!isOwner || generating"
            placeholder="请描述你想生成的网站，越详细效果越好哦"
            @keydown.enter.exact.prevent="handleSend"
          />
          <a-button
            type="primary"
            :loading="generating"
            :disabled="!isOwner || generating || !input.trim()"
            @click="handleSend"
            class="send-btn"
          >
            {{ generating ? '生成中' : '发送' }}
          </a-button>
        </div>
      </div>

      <!-- 右侧预览区 -->
      <div class="preview-panel">
        <div class="preview-header">
          <span>网站效果预览</span>
          <a-tag v-if="previewReady" color="green">已生成</a-tag>
          <a-tag v-else color="orange">未生成</a-tag>
        </div>
        <div v-if="previewReady" class="preview-frame-wrap">
          <iframe :src="previewUrl" class="preview-frame" title="网站预览" />
        </div>
        <div v-else class="preview-empty">
          <a-empty description="生成完成后将在此展示网站效果" />
        </div>
      </div>
    </div>

    <!-- 应用详情弹窗 -->
    <a-modal v-model:open="detailVisible" title="应用详情" :footer="null" width="460px">
      <div class="detail-body">
        <div class="detail-row">
          <span class="detail-label">创建者</span>
          <div class="detail-creator">
            <a-avatar :src="appInfo.user?.userAvatar" :size="36">
              {{ appInfo.user?.userName?.charAt(0) || '?' }}
            </a-avatar>
            <span class="creator-name">{{ appInfo.user?.userName || '-' }}</span>
          </div>
        </div>
        <div class="detail-row">
          <span class="detail-label">创建时间</span>
          <span class="detail-value">{{ formatTime(appInfo.createTime) }}</span>
        </div>

        <div v-if="canManage" class="detail-actions">
          <a-button @click="handleEdit">修改</a-button>
          <a-popconfirm
            title="确定删除该应用吗？删除后不可恢复"
            ok-text="确定删除"
            ok-type="danger"
            cancel-text="取消"
            @confirm="handleDelete"
          >
            <a-button danger :loading="deleting">删除</a-button>
          </a-popconfirm>
        </div>
      </div>
    </a-modal>

    <!-- 部署成功弹窗 -->
    <DeploySuccessModal v-model:open="deployModalVisible" :deploy-url="deployUrl" />
  </div>
</template>

<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { getAppVoById, deployApp, deleteApp, deleteAppByAdmin } from '@/api/appController'
import { useUserStore } from '@/stores/user'
import { API_BASE_URL, getStaticPreviewUrl, getDeployUrl } from '@/config/env'
import { formatCodeGenType } from '@/utils/codeGenTypes'
import MarkdownRenderer from '@/components/MarkdownRenderer.vue'
import DeploySuccessModal from '@/components/DeploySuccessModal.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const appId = computed(() => route.params.id)
const appInfo = ref(null)
const messages = ref([])
const input = ref('')
const generating = ref(false)
const deploying = ref(false)
const previewReady = ref(false)
const detailVisible = ref(false)
const deployModalVisible = ref(false)
const deployUrl = ref('')
const messagesRef = ref(null)
const eventSourceRef = ref(null)
const hasAutoSent = ref(false)

const isOwner = computed(() => !!userStore.loginUser && appInfo.value?.userId === userStore.loginUser.id)
// 本人或管理员可修改、删除应用
const canManage = computed(() => isOwner.value || userStore.isAdmin)
const deleting = ref(false)
const previewUrl = computed(() =>
  appInfo.value ? getStaticPreviewUrl(appInfo.value.codeGenType, appInfo.value.id) : '',
)

const formatTime = (t) => (t ? new Date(t).toLocaleString('zh-CN', { hour12: false }) : '-')

const scrollToBottom = async () => {
  await nextTick()
  const el = messagesRef.value
  if (el) el.scrollTop = el.scrollHeight
}

const loadAppInfo = async () => {
  try {
    const res = await getAppVoById({ id: appId.value })
    if (res.data.code === 0 && res.data.data) {
      appInfo.value = res.data.data
      return true
    }
    message.error(res.data.message || '应用不存在')
    router.back()
    return false
  } catch {
    return false
  }
}

// 探测预览文件是否存在，避免重进页面重复触发生成
const checkGenerated = async () => {
  if (!previewUrl.value) {
    previewReady.value = false
    return false
  }
  try {
    const res = await fetch(previewUrl.value, { method: 'GET', credentials: 'include' })
    previewReady.value = res.ok
    return res.ok
  } catch {
    previewReady.value = false
    return false
  }
}

const createChat = (prompt) => {
  const value = (prompt || '').trim()
  if (!value || generating.value) return
  generating.value = true
  messages.value.push({ role: 'user', content: value })
  const aiMsg = { role: 'assistant', content: '' }
  messages.value.push(aiMsg)
  scrollToBottom()

  const params = new URLSearchParams({ appId: appId.value, prompt: value })
  const url = `${API_BASE_URL}/app/chat/gen/code?${params.toString()}`
  const es = new EventSource(url, { withCredentials: true })
  eventSourceRef.value = es

  es.onmessage = (e) => {
    try {
      const parsed = JSON.parse(e.data)
      if (parsed.d) {
        aiMsg.content += parsed.d
        scrollToBottom()
      }
    } catch {
      // 忽略非 JSON 片段
    }
  }
  es.addEventListener('done', () => {
    es.close()
    generating.value = false
    onGenerationDone()
  })
  es.onerror = () => {
    es.close()
    generating.value = false
    if (!aiMsg.content) {
      aiMsg.content = '⚠️ 生成失败，请检查后端服务后重试'
      scrollToBottom()
    }
  }
}

const onGenerationDone = async () => {
  await loadAppInfo()
  await checkGenerated()
  scrollToBottom()
}

const handleSend = () => {
  if (!input.value.trim() || generating.value) return
  const value = input.value
  input.value = ''
  createChat(value)
}

const handleDeploy = async () => {
  deploying.value = true
  try {
    const res = await deployApp({ appId: appId.value })
    if (res.data.code === 0 && res.data.data) {
      deployUrl.value = res.data.data
      deployModalVisible.value = true
      await loadAppInfo()
    } else {
      message.error(res.data.message || '部署失败')
    }
  } catch {
    // 错误提示已由拦截器统一处理
  } finally {
    deploying.value = false
  }
}

const viewDeployedWork = () => {
  if (appInfo.value?.deployKey) window.open(getDeployUrl(appInfo.value.deployKey), '_blank')
}

// 修改应用信息
const handleEdit = () => {
  detailVisible.value = false
  router.push(`/app/edit/${appId.value}`)
}

// 删除应用：管理员走管理端接口，创建者走普通接口
const handleDelete = async () => {
  deleting.value = true
  try {
    const res = userStore.isAdmin
      ? await deleteAppByAdmin({ id: appId.value })
      : await deleteApp({ id: appId.value })
    if (res.data?.code === 0) {
      message.success('删除成功')
      detailVisible.value = false
      router.replace('/')
    } else {
      message.error(res.data?.message || '删除失败')
    }
  } catch {
    // 错误提示已由拦截器统一处理
  } finally {
    deleting.value = false
  }
}

const init = async () => {
  const ok = await loadAppInfo()
  if (!ok) return
  const generated = await checkGenerated()
  // 仅创建者首次进入且尚未生成时，自动以初始提示词发起生成
  if (!generated && isOwner.value && appInfo.value?.initPrompt && !hasAutoSent.value) {
    hasAutoSent.value = true
    createChat(appInfo.value.initPrompt)
  }
}

watch(appId, init, { immediate: true })

onBeforeUnmount(() => {
  if (eventSourceRef.value) {
    eventSourceRef.value.close()
    eventSourceRef.value = null
  }
})
</script>

<style scoped>
.app-chat-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 64px - 55px); /* 减去顶部导航与固定底栏高度 */
  margin-bottom: -64px; /* 抵消 BasicLayout 为固定 footer 预留的底部内边距 */
  padding: 0;
  gap: 0;
  background: #fff;
}

.chat-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: #fff;
  padding: 10px 20px;
  border-bottom: 1px solid #f0f0f0;
  flex-wrap: wrap;
  gap: 12px;
}
.app-name { margin: 0; font-size: 17px; color: #1a1a1a; }
.chat-header-left { display: flex; align-items: center; gap: 12px; }

.chat-body {
  flex: 1;
  display: flex;
  gap: 0;
  min-height: 0;
}

/* 左对话 : 右预览 = 2 : 3 */
.chat-panel {
  flex: 2;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-right: 1px solid #f0f0f0;
  overflow: hidden;
}
.messages {
  flex: 1;
  overflow-y: auto;
  padding: 16px;
  background: #f7f8fa;
}
.empty-tip { display: flex; align-items: center; justify-content: center; height: 100%; }
.message-row { display: flex; margin-bottom: 16px; }
.message-row.is-user { justify-content: flex-end; }
.message-bubble {
  max-width: 80%;
  padding: 10px 14px;
  border-radius: 10px;
  line-height: 1.6;
  word-break: break-word;
}
.message-bubble.user { background: #1890ff; color: #fff; }
.message-bubble.assistant {
  max-width: 100%;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #f0f0f0;
  box-shadow: 0 1px 4px rgba(15, 23, 42, 0.04);
}
.user-text { white-space: pre-wrap; }

.input-area {
  display: flex;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid #f0f0f0;
}
.send-btn { flex-shrink: 0; }

.preview-panel {
  flex: 3;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: hidden;
}
.preview-header {
  padding: 10px 16px;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 600;
}
.preview-frame-wrap { flex: 1; }
.preview-frame { width: 100%; height: 100%; border: none; background: #fff; }
.preview-empty { flex: 1; display: flex; align-items: center; justify-content: center; }

/* 应用详情弹窗 */
.detail-body {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.detail-row {
  display: flex;
  align-items: center;
  gap: 16px;
}
.detail-label {
  flex: 0 0 68px;
  color: #86909c;
  font-size: 14px;
}
.detail-value {
  color: #1f2329;
  font-size: 14px;
}
.detail-creator {
  display: flex;
  align-items: center;
  gap: 10px;
}
.creator-name {
  color: #1f2329;
  font-size: 14px;
  font-weight: 500;
}
.detail-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 14px;
  border-top: 1px solid #f0f0f0;
}

@media (max-width: 992px) {
  .chat-body { flex-direction: column; }
  .chat-panel { flex: 0 0 auto; max-height: 50vh; border-right: none; border-bottom: 1px solid #f0f0f0; }
  .preview-panel { flex: 1; min-height: 50vh; }
  .app-chat-page { height: auto; min-height: calc(100vh - 119px); }
}
</style>
