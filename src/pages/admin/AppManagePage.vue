<template>
  <div class="app-manage-page">
    <a-card title="应用管理">
      <div class="content-area">
        <div class="toolbar">
          <a-select v-model:value="searchField" style="width: 140px" :options="searchFieldOptions" />
          <a-input-search
            v-model:value="keyword"
            placeholder="请输入关键字"
            allow-clear
            class="search-input"
            @search="search"
            @change="(e) => { if (!e.target.value) search() }"
          />
          <a-button @click="loadData">刷新</a-button>
        </div>

        <a-table
          :columns="columns"
          :data-source="dataList"
          :loading="loading"
          :pagination="pagination"
          row-key="id"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.dataIndex === 'cover'">
              <img v-if="record.cover" :src="record.cover" class="cover-thumb" />
              <span v-else>-</span>
            </template>
            <template v-else-if="column.dataIndex === 'codeGenType'">
              <a-tag color="blue">{{ formatCodeGenType(record.codeGenType) }}</a-tag>
            </template>
            <template v-else-if="column.dataIndex === 'userName'">
              {{ record.user?.userName || '-' }}
            </template>
            <template v-else-if="column.dataIndex === 'priority'">
              <a-tag v-if="record.priority === 99" color="gold">精选</a-tag>
              <span v-else>{{ record.priority ?? '-' }}</span>
            </template>
            <template v-else-if="column.dataIndex === 'createTime'">
              {{ formatTime(record.createTime) }}
            </template>
            <template v-else-if="column.dataIndex === 'action'">
              <a-space>
                <a-button type="link" @click="handleEdit(record)">编辑</a-button>
                <a-popconfirm
                  title="确定将该应用设为精选吗？（优先级设为 99）"
                  ok-text="确定"
                  cancel-text="取消"
                  @confirm="handleFeatured(record)"
                >
                  <a-button type="link" :disabled="record.priority === 99">精选</a-button>
                </a-popconfirm>
                <a-popconfirm
                  title="确定删除该应用吗？删除后不可恢复"
                  ok-text="确定删除"
                  ok-type="danger"
                  cancel-text="取消"
                  @confirm="handleDelete(record)"
                >
                  <a-button type="link" danger>删除</a-button>
                </a-popconfirm>
              </a-space>
            </template>
          </template>
        </a-table>
      </div>
    </a-card>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { message } from 'ant-design-vue'
import {
  listAppVoByPageByAdmin,
  deleteAppByAdmin,
  updateAppByAdmin,
} from '@/api/appController'
import { formatCodeGenType } from '@/utils/codeGenTypes'

const route = useRoute()
const router = useRouter()

const loading = ref(false)
const dataList = ref([])
const keyword = ref('')
const searchField = ref('appName')

const searchFieldOptions = [
  { label: '应用名称', value: 'appName' },
  { label: '应用 ID', value: 'id' },
  { label: '用户 ID', value: 'userId' },
  { label: '生成类型', value: 'codeGenType' },
  { label: '优先级', value: 'priority' },
  { label: '部署标识', value: 'deployKey' },
]

const pagination = reactive({
  current: 1,
  pageSize: 10,
  total: 0,
  showSizeChanger: true,
  showTotal: (total) => `共 ${total} 条`,
})

const columns = [
  { title: '封面', dataIndex: 'cover', width: 90 },
  { title: '应用名称', dataIndex: 'appName' },
  { title: '生成类型', dataIndex: 'codeGenType', width: 150 },
  { title: '创建者', dataIndex: 'userName', width: 140 },
  { title: '优先级', dataIndex: 'priority', width: 100 },
  { title: '创建时间', dataIndex: 'createTime', width: 180 },
  { title: '操作', dataIndex: 'action', width: 220, fixed: 'right' },
]

const formatTime = (t) => (t ? new Date(t).toLocaleString('zh-CN', { hour12: false }) : '-')

const loadData = async () => {
  loading.value = true
  try {
    const params = {
      pageNum: pagination.current,
      pageSize: pagination.pageSize,
    }
    const kw = keyword.value.trim()
    if (kw) params[searchField.value] = kw
    const res = await listAppVoByPageByAdmin(params)
    if (res.data.code === 0) {
      dataList.value = res.data.data?.list || []
      pagination.total = res.data.data?.total || 0
    }
  } catch {
    // 错误提示已由拦截器统一处理
  } finally {
    loading.value = false
  }
}

const search = () => {
  pagination.current = 1
  loadData()
}

const handleTableChange = (pag) => {
  pagination.current = pag.current
  pagination.pageSize = pag.pageSize
  loadData()
}

// 编辑：在新标签页打开应用信息修改页，携带当前分页与搜索条件，便于保存后回到原位置
const handleEdit = (record) => {
  const href = router.resolve({
    path: `/app/edit/${record.id}`,
    query: {
      pageNum: pagination.current,
      pageSize: pagination.pageSize,
      searchField: searchField.value,
      keyword: keyword.value.trim() || undefined,
    },
  }).href
  window.open(href, '_blank')
}

// 精选：设置优先级为 99
const handleFeatured = async (record) => {
  try {
    const res = await updateAppByAdmin({ id: record.id, priority: 99 })
    if (res.data.code === 0) {
      message.success('已设为精选')
      loadData()
    } else {
      message.error(res.data.message || '操作失败')
    }
  } catch {
    // 错误提示已由拦截器统一处理
  }
}

const handleDelete = async (record) => {
  try {
    const res = await deleteAppByAdmin({ id: record.id })
    const ok = res.data === true || res.data?.code === 0
    if (ok) {
      message.success('已删除')
      loadData()
    } else {
      message.error(res.data?.message || '删除失败')
    }
  } catch {
    // 错误提示已由拦截器统一处理
  }
}

// 从编辑页返回时还原分页与搜索条件
const initFromQuery = () => {
  const q = route.query
  if (q.pageNum) pagination.current = Math.max(1, Number(q.pageNum) || 1)
  if (q.pageSize) pagination.pageSize = Number(q.pageSize) || 10
  if (q.searchField) searchField.value = String(q.searchField)
  if (q.keyword) keyword.value = String(q.keyword)
}

initFromQuery()
loadData()
</script>

<style scoped>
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
.search-input { width: 280px; }
.cover-thumb { width: 60px; height: 40px; object-fit: cover; border-radius: 4px; border: 1px solid #f0f0f0; }
</style>
