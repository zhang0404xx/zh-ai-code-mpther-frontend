<template>
  <div class="user-manage-page">
    <a-card title="用户管理">
      <div class="content-area">
        <div class="toolbar">
          <a-input-search
            v-model:value="keyword"
            placeholder="搜索账号 / 用户名"
            allow-clear
            class="search-input"
          />
          <a-button @click="refresh">刷新</a-button>
        </div>

        <a-table
          :columns="columns"
          :data-source="displayList"
          :loading="loading"
          :pagination="pagination"
          row-key="id"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'userAvatar'">
              <a-avatar :src="record.userAvatar" :size="32">
                {{ record.userName?.charAt(0) }}
              </a-avatar>
            </template>
            <template v-else-if="column.dataIndex === 'userRole'">
              <a-tag :color="roleColor(record.userRole)">{{ roleText(record.userRole) }}</a-tag>
            </template>
            <template v-else-if="column.dataIndex === 'createTime'">
              {{ formatTime(record.createTime) }}
            </template>
            <template v-else-if="column.dataIndex === 'action'">
              <a-popconfirm
                title="确定封禁该用户吗？封禁后该用户将无法继续使用平台"
                ok-text="确定封禁"
                cancel-text="取消"
                @confirm="handleBan(record)"
              >
                <a-button type="link" danger :disabled="record.userRole === 'admin'">封禁</a-button>
              </a-popconfirm>
            </template>
          </template>
        </a-table>
      </div>
    </a-card>
  </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { message } from 'ant-design-vue'
import { listUserVoByPage, remove } from '@/api/userController'

const loading = ref(false)
const keyword = ref('')
const current = ref(1)
const pageSize = ref(10)

// 无关键字时走后端分页
const pageData = ref([])
const remoteTotal = ref(0)
// 有关键字时一次性拉取全量用户，在本地筛选 + 分页
const allUsers = ref([])
const allLoaded = ref(false)

const isSearching = computed(() => !!keyword.value.trim())

// 关键字命中的全量结果
const searchMatched = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  if (!kw) {
    return []
  }
  return allUsers.value.filter(
    (user) =>
      user.userAccount?.toLowerCase().includes(kw) ||
      user.userName?.toLowerCase().includes(kw),
  )
})

// 表格当前页数据：搜索时为筛选结果的本地分页，否则为后端返回的当前页
const displayList = computed(() => {
  if (!isSearching.value) {
    return pageData.value
  }
  const start = (current.value - 1) * pageSize.value
  return searchMatched.value.slice(start, start + pageSize.value)
})

// 总条数：保证分页页码与筛选后的结果数量一致，不会出现空白页
const displayTotal = computed(() =>
  isSearching.value ? searchMatched.value.length : remoteTotal.value,
)

const pagination = computed(() => ({
  current: current.value,
  pageSize: pageSize.value,
  total: displayTotal.value,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 条`,
}))

// 字段中文名映射，后端新增字段时未命中则回退显示原始字段名
const fieldLabels = {
  id: 'ID',
  userAccount: '账号',
  userName: '用户名',
  userAvatar: '头像',
  userProfile: '简介',
  userRole: '角色',
  createTime: '创建时间',
}

// 根据接口返回的用户字段动态生成列，末尾追加操作列
const columns = computed(() => {
  const first = displayList.value[0]
  const dynamicColumns = first
    ? Object.keys(first).map((key) => ({
        title: fieldLabels[key] || key,
        dataIndex: key,
        ellipsis: key === 'userProfile',
      }))
    : []
  return [...dynamicColumns, { title: '操作', dataIndex: 'action', width: 100 }]
})

const roleText = (role) => {
  const map = { admin: '管理员', user: '普通用户', ban: '已封禁' }
  return map[role] || role || '-'
}

const roleColor = (role) => {
  const map = { admin: 'gold', user: 'blue', ban: 'red' }
  return map[role] || 'default'
}

const formatTime = (time) => (time ? new Date(time).toLocaleString('zh-CN', { hour12: false }) : '-')

// 后端分页查询
const loadPageData = async () => {
  loading.value = true
  try {
    const res = await listUserVoByPage({
      pageNum: current.value,
      pageSize: pageSize.value,
    })
    if (res.data.code === 0) {
      pageData.value = res.data.data?.list || []
      remoteTotal.value = res.data.data?.total || 0
    }
  } catch {
    // 失败提示已由 Axios 响应拦截器统一弹出
  } finally {
    loading.value = false
  }
}

// 逐页拉取全量用户，供关键字搜索使用
const loadAllUsers = async () => {
  loading.value = true
  try {
    const fetchSize = 100
    const list = []
    let pageNum = 1
    let total = 0
    do {
      const res = await listUserVoByPage({ pageNum, pageSize: fetchSize })
      if (res.data.code !== 0) {
        break
      }
      const page = res.data.data
      list.push(...(page?.list || []))
      total = page?.total || 0
      pageNum++
    } while (list.length < total)
    allUsers.value = list
    allLoaded.value = true
  } catch {
    // 失败提示已由 Axios 响应拦截器统一弹出
  } finally {
    loading.value = false
  }
}

// 关键字变化：回到第一页，首次搜索时加载全量数据
watch(keyword, async (value) => {
  current.value = 1
  if (value.trim() && !allLoaded.value) {
    await loadAllUsers()
  }
})

const refresh = () => (isSearching.value ? loadAllUsers() : loadPageData())

const handleTableChange = (pag) => {
  current.value = pag.current
  pageSize.value = pag.pageSize
  if (!isSearching.value) {
    loadPageData()
  }
}

// 封禁用户（逻辑删除）
const handleBan = async (record) => {
  try {
    const res = await remove({ id: record.id })
    // 接口既可能返回统一结果结构，也可能返回布尔值
    const isSuccess = res.data === true || res.data?.code === 0
    if (isSuccess) {
      message.success('已封禁该用户')
      refresh()
    } else {
      message.error(res.data?.message || '封禁失败')
    }
  } catch {
    // 失败提示已由 Axios 响应拦截器统一弹出
  }
}

onMounted(loadPageData)
</script>

<style scoped>
.user-manage-page {
  padding: 24px;
}

.content-area {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
}

.search-input {
  width: 280px;
}

@media (max-width: 768px) {
  .user-manage-page {
    padding: 12px;
  }
}
</style>
