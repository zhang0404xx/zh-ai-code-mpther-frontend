<template>
  <a-modal
    :open="open"
    title="部署成功"
    :footer="null"
    @update:open="(val) => emit('update:open', val)"
  >
    <a-result status="success" title="应用部署成功" sub-title="点击下方按钮访问已部署的网站">
      <template #extra>
        <a-space>
          <a-button type="primary" @click="openSite">访问网站</a-button>
          <a-button @click="copyUrl">复制链接</a-button>
        </a-space>
      </template>
    </a-result>
    <a-input :value="deployUrl" readonly class="deploy-url-input" />
  </a-modal>
</template>

<script setup>
import { message } from 'ant-design-vue'

const props = defineProps({
  open: { type: Boolean, default: false },
  deployUrl: { type: String, default: '' },
})
const emit = defineEmits(['update:open', 'open-site'])

const openSite = () => {
  if (props.deployUrl) {
    window.open(props.deployUrl, '_blank')
    emit('open-site')
  }
}

const copyUrl = async () => {
  if (!props.deployUrl) return
  try {
    await navigator.clipboard.writeText(props.deployUrl)
    message.success('链接已复制')
  } catch {
    message.warning('复制失败，请手动复制')
  }
}
</script>

<style scoped>
.deploy-url-input {
  margin-top: 16px;
}
</style>
