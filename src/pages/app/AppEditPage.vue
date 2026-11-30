<template>
  <div class="app-edit-page">
    <a-card class="panel" title="基本信息">
      <a-alert
        v-if="!canEdit"
        type="warning"
        show-icon
        message="无编辑权限"
        description="普通用户只能编辑自己创建的应用，当前应用不可修改。"
        class="no-permission"
      />

      <a-form ref="formRef" :model="formState" layout="vertical">
        <a-form-item
          label="应用名称"
          name="appName"
          :rules="[{ required: true, message: '请输入应用名称' }]"
        >
          <a-input
            v-model:value="formState.appName"
            placeholder="请输入应用名称"
            :disabled="!canEdit"
            :maxlength="50"
            show-count
          />
        </a-form-item>

        <a-form-item label="应用封面" name="cover">
          <div class="cover-uploader">
            <a-input
              v-model:value="formState.cover"
              placeholder="https://example.com/cover.png"
              :disabled="!canEdit"
              allow-clear
            />
            <a-upload
              :show-upload-list="false"
              accept="image/png,image/jpeg"
              :before-upload="handleUpload"
              :disabled="!canEdit"
            >
              <a-button :loading="uploading" :disabled="!canEdit">
                <template #icon><UploadOutlined /></template>
                上传图片
              </a-button>
            </a-upload>
          </div>
          <div class="cover-preview">
            <img v-if="formState.cover" :src="formState.cover" alt="封面预览" />
            <span v-else class="cover-empty">暂无封面</span>
          </div>
          <div class="field-hint">支持图片链接，建议尺寸：400x300，仅支持 PNG / JPEG，最大 5MB</div>
        </a-form-item>

        <a-form-item v-if="isAdmin" label="优先级" name="priority">
          <a-input-number
            v-model:value="formState.priority"
            :min="0"
            :max="100"
            style="width: 160px"
            placeholder="数值越大越靠前"
          />
          <div class="field-hint">设置为 99 表示精选应用</div>
        </a-form-item>

        <a-form-item label="初始提示词">
          <a-textarea
            :value="formState.initPrompt"
            :maxlength="1000"
            show-count
            disabled
            :auto-size="{ minRows: 4, maxRows: 8 }"
          />
          <div class="field-hint">初始提示词不可修改</div>
        </a-form-item>
      </a-form>
    </a-card>

    <a-card class="panel" title="部署信息">
      <a-form layout="vertical">
        <a-form-item label="生成类型">
          <a-input :value="formatCodeGenType(appInfo?.codeGenType)" disabled />
          <div class="field-hint">生成类型不可修改</div>
        </a-form-item>
        <a-form-item label="部署密钥">
          <a-input :value="appInfo?.deployKey || '尚未部署'" disabled />
          <div class="field-hint">部署密钥不可修改</div>
        </a-form-item>
      </a-form>

      <div class="actions">
        <a-button type="primary" :loading="saving" :disabled="!canEdit" @click="handleSave">
          保存修改
        </a-button>
        <a-button :disabled="!canEdit" @click="handleReset">重置</a-button>
        <a-button type="link" @click="goChat">进入对话</a-button>
      </div>
    </a-card>

    <a-card class="panel" title="应用信息">
      <a-descriptions bordered :column="2" size="middle" :label-style="{ width: '110px' }">
        <a-descriptions-item label="应用ID">{{ appInfo?.id ?? '-' }}</a-descriptions-item>
        <a-descriptions-item label="创建者">
          <a-space v-if="appInfo?.user">
            <a-avatar :src="appInfo.user.userAvatar" :size="22">
              {{ appInfo.user.userName?.charAt(0) || 'U' }}
            </a-avatar>
            {{ appInfo.user.userName || '-' }}
          </a-space>
          <span v-else>-</span>
        </a-descriptions-item>
        <a-descriptions-item label="创建时间">{{ formatTime(appInfo?.createTime) }}</a-descriptions-item>
        <a-descriptions-item label="更新时间">{{ formatTime(appInfo?.updateTime) }}</a-descriptions-item>
        <a-descriptions-item label="部署时间">{{ formatTime(appInfo?.deployedTime) }}</a-descriptions-item>
        <a-descriptions-item label="访问链接">
          <a
            v-if="appInfo?.deployKey"
            :href="getDeployUrl(appInfo.deployKey)"
            target="_blank"
            rel="noopener noreferrer"
          >
            查看预览
          </a>
          <span v-else>-</span>
        </a-descriptions-item>
      </a-descriptions>
    </a-card>

    <!-- 保存成功后的去向选择（应用管理场景） -->
    <a-modal
      v-model:open="saveSuccessVisible"
      title="保存成功"
      :mask-closable="false"
      :footer="null"
      width="440px"
    >
      <p class="save-tip">应用信息已更新，请选择接下来的操作：</p>
      <div class="save-actions">
        <a-button @click="stayOnPage">留在当前页面</a-button>
        <a-button type="primary" @click="backToAppManage">回到应用管理</a-button>
      </div>
    </a-modal>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import { UploadOutlined } from '@ant-design/icons-vue'
import { getAppVoById, updateApp, updateAppByAdmin } from '@/api/appController'
import { uploadImage } from '@/api/fileController'
import { getDeployUrl } from '@/config/env'
import { formatCodeGenType } from '@/utils/codeGenTypes'
import { useUserStore } from '@/stores/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref(null)
const saving = ref(false)
const uploading = ref(false)
const saveSuccessVisible = ref(false)
const appInfo = ref(null)

const formState = reactive({
  appName: '',
  cover: '',
  priority: 0,
  initPrompt: '',
})

// 用于「重置」还原到服务端当前数据
let snapshot = { appName: '', cover: '', priority: 0 }

const isOwner = computed(() => !!userStore.loginUser && appInfo.value?.userId === userStore.loginUser.id)
const isAdmin = computed(() => userStore.isAdmin)
const canEdit = computed(() => isAdmin.value || isOwner.value)

const formatTime = (t) => (t ? new Date(t).toLocaleString('zh-CN', { hour12: false }) : '-')

const fillForm = (data) => {
  formState.appName = data.appName || ''
  formState.cover = data.cover || ''
  formState.priority = data.priority ?? 0
  formState.initPrompt = data.initPrompt || ''
  snapshot = {
    appName: formState.appName,
    cover: formState.cover,
    priority: formState.priority,
  }
}

const loadAppInfo = async () => {
  try {
    const res = await getAppVoById({ id: route.params.id })
    if (res.data.code === 0 && res.data.data) {
      appInfo.value = res.data.data
      fillForm(res.data.data)
    } else {
      message.error(res.data.message || '应用不存在')
      router.back()
    }
  } catch {
    // 错误提示已由拦截器统一处理
  }
}

// 上传封面：调用后端 /file/upload，成功后自动填入封面地址
const handleUpload = async (file) => {
  if (!canEdit.value) return false
  if (!['image/png', 'image/jpeg'].includes(file.type)) {
    message.error('仅支持 PNG / JPEG 格式的图片')
    return false
  }
  if (file.size > 5 * 1024 * 1024) {
    message.error('图片大小不能超过 5MB')
    return false
  }
  uploading.value = true
  try {
    const res = await uploadImage({}, file)
    if (res.data.code === 0 && res.data.data) {
      formState.cover = res.data.data
      message.success('图片上传成功')
    } else {
      message.error(res.data.message || '图片上传失败')
    }
  } catch {
    // 错误提示已由拦截器统一处理
  } finally {
    uploading.value = false
  }
  return false
}

const handleSave = async () => {
  if (!canEdit.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    const payload = { id: route.params.id, appName: formState.appName.trim(), cover: formState.cover }
    const res = isAdmin.value
      ? await updateAppByAdmin({ ...payload, priority: formState.priority })
      : await updateApp(payload)
    if (res.data?.code === 0) {
      message.success('保存成功')
      snapshot = {
        appName: formState.appName,
        cover: formState.cover,
        priority: formState.priority,
      }
      await loadAppInfo()
      // 应用管理入口进入时可选择返回列表页
      if (isAdmin.value) saveSuccessVisible.value = true
    } else {
      message.error(res.data?.message || '保存失败')
    }
  } catch {
    // 错误提示已由拦截器统一处理
  } finally {
    saving.value = false
  }
}

const handleReset = () => {
  formState.appName = snapshot.appName
  formState.cover = snapshot.cover
  formState.priority = snapshot.priority
  formRef.value?.clearValidate()
}

const goChat = () => router.push(`/app/chat/${route.params.id}`)

// 留在当前编辑页，仅关闭弹窗
const stayOnPage = () => {
  saveSuccessVisible.value = false
}

// 回到应用管理列表，并还原页码与搜索条件
const backToAppManage = () => {
  const query = {}
  ;['pageNum', 'pageSize', 'searchField', 'keyword'].forEach((key) => {
    if (route.query[key]) query[key] = route.query[key]
  })
  const target = router.resolve({ path: '/admin/app', query })
  saveSuccessVisible.value = false
  // 从应用管理新标签页打开时，让原列表页跳转到目标位置并关闭当前标签页
  if (window.opener && !window.opener.closed) {
    window.opener.location.href = target.href
    window.close()
    return
  }
  router.push(target)
}

onMounted(loadAppInfo)
</script>

<style scoped>
.app-edit-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 20px 16px 96px;
  background: #f5f6f8;
  min-height: calc(100vh - 64px - 55px);
  margin-bottom: -64px; /* 抵消 BasicLayout 为固定 footer 预留的底部内边距 */
}

.panel {
  width: 100%;
  max-width: 760px;
}

.no-permission {
  margin-bottom: 16px;
}

.cover-uploader {
  display: flex;
  align-items: center;
  gap: 12px;
}
.cover-uploader :deep(.ant-input) {
  flex: 1;
}

.cover-preview {
  margin-top: 12px;
  width: 100%;
  max-width: 360px;
  aspect-ratio: 4 / 3;
  border: 1px dashed #e5e6eb;
  border-radius: 6px;
  background: #fafafa;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.cover-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.cover-empty {
  color: #bfbfbf;
  font-size: 13px;
}

.field-hint {
  margin-top: 6px;
  font-size: 12px;
  color: #8c8c8c;
  line-height: 1.5;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
  padding-top: 4px;
}

.save-tip {
  margin: 0 0 20px;
  color: #4e5969;
}
.save-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

@media (max-width: 576px) {
  .cover-uploader {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
