<template>
  <div
    ref="containerRef"
    class="markdown-content"
    @click="handleContainerClick"
    v-html="renderedHtml"
  ></div>
</template>

<script setup>
import { onBeforeUnmount, ref, watch } from 'vue'
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js/lib/core'
import xml from 'highlight.js/lib/languages/xml'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import typescript from 'highlight.js/lib/languages/typescript'
import json from 'highlight.js/lib/languages/json'
import bash from 'highlight.js/lib/languages/bash'
import java from 'highlight.js/lib/languages/java'
import sql from 'highlight.js/lib/languages/sql'
import python from 'highlight.js/lib/languages/python'

// 按需注册语言，避免打包 highlight.js 全量语言包
hljs.registerLanguage('xml', xml)
hljs.registerLanguage('css', css)
hljs.registerLanguage('javascript', javascript)
hljs.registerLanguage('typescript', typescript)
hljs.registerLanguage('json', json)
hljs.registerLanguage('bash', bash)
hljs.registerLanguage('java', java)
hljs.registerLanguage('sql', sql)
hljs.registerLanguage('python', python)

const props = defineProps({
  content: { type: String, default: '' },
})

// 常见代码块语言别名归一化
const LANG_ALIAS = {
  html: 'xml',
  xhtml: 'xml',
  vue: 'xml',
  svg: 'xml',
  js: 'javascript',
  jsx: 'javascript',
  mjs: 'javascript',
  ts: 'typescript',
  tsx: 'typescript',
  sh: 'bash',
  shell: 'bash',
  zsh: 'bash',
  py: 'python',
}

const normalizeLang = (lang) => {
  const value = (lang || '').toLowerCase()
  if (!value) return ''
  return LANG_ALIAS[value] || value
}

const md = new MarkdownIt({
  html: false,
  linkify: true,
  breaks: true,
  typographer: true,
})

// 代码块：自带头部（语言标签 + 复制按钮）
md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx]
  const info = token.info ? md.utils.unescapeAll(token.info).trim() : ''
  const rawLang = info.split(/\s+/)[0] || ''
  const lang = normalizeLang(rawLang)
  const langLabel = rawLang || 'text'

  let highlighted
  if (lang && hljs.getLanguage(lang)) {
    try {
      highlighted = hljs.highlight(token.content, { language: lang, ignoreIllegals: true }).value
    } catch {
      highlighted = md.utils.escapeHtml(token.content)
    }
  } else {
    highlighted = md.utils.escapeHtml(token.content)
  }

  return `<div class="code-block">
  <div class="code-block-header">
    <span class="code-block-lang">${md.utils.escapeHtml(langLabel)}</span>
    <button type="button" class="code-copy-btn" aria-label="复制代码">复制</button>
  </div>
  <pre class="hljs"><code class="language-${md.utils.escapeHtml(lang || 'text')}">${highlighted}</code></pre>
</div>`
}

// 表格外层包裹，窄屏可横向滚动
md.renderer.rules.table_open = () => '<div class="table-wrapper"><table>'
md.renderer.rules.table_close = () => '</table></div>'

// 链接统一新窗口打开
const defaultLinkOpen =
  md.renderer.rules.link_open ||
  ((tokens, idx, options, env, self) => self.renderToken(tokens, idx, options))
md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
  tokens[idx].attrSet('target', '_blank')
  tokens[idx].attrSet('rel', 'noopener noreferrer')
  return defaultLinkOpen(tokens, idx, options, env, self)
}

const containerRef = ref(null)
const renderedHtml = ref('')

// 流式输出时用 requestAnimationFrame 合并渲染，避免每个片段都全量解析
let rafId = 0
const scheduleRender = () => {
  if (rafId) return
  rafId = requestAnimationFrame(() => {
    rafId = 0
    renderedHtml.value = md.render(props.content || '')
  })
}

watch(() => props.content, scheduleRender, { immediate: true })

onBeforeUnmount(() => {
  if (rafId) cancelAnimationFrame(rafId)
})

const copyText = async (text) => {
  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text)
    return
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

const handleContainerClick = async (event) => {
  const btn = event.target.closest('.code-copy-btn')
  if (!btn || !containerRef.value?.contains(btn)) return
  const code = btn.closest('.code-block')?.querySelector('code')
  if (!code) return
  const original = '复制'
  try {
    await copyText(code.textContent)
    btn.textContent = '已复制'
    btn.classList.add('is-copied')
    setTimeout(() => {
      btn.textContent = original
      btn.classList.remove('is-copied')
    }, 1500)
  } catch {
    btn.textContent = '复制失败'
    setTimeout(() => {
      btn.textContent = original
    }, 1500)
  }
}
</script>

<style scoped>
.markdown-content {
  font-size: 14px;
  line-height: 1.75;
  color: #1f2329;
  word-break: break-word;
  overflow-wrap: anywhere;
}

/* 收拢首尾元素的外边距，避免气泡上下留白过大 */
.markdown-content :deep(*:first-child) {
  margin-top: 0;
}
.markdown-content :deep(*:last-child) {
  margin-bottom: 0;
}

.markdown-content :deep(h1),
.markdown-content :deep(h2),
.markdown-content :deep(h3),
.markdown-content :deep(h4),
.markdown-content :deep(h5),
.markdown-content :deep(h6) {
  margin: 1.4em 0 0.6em;
  font-weight: 600;
  line-height: 1.3;
  color: #1f2329;
}
.markdown-content :deep(h1) {
  font-size: 1.45em;
  padding-bottom: 0.3em;
  border-bottom: 1px solid #eaecf0;
}
.markdown-content :deep(h2) {
  font-size: 1.25em;
  padding-bottom: 0.25em;
  border-bottom: 1px solid #f0f1f4;
}
.markdown-content :deep(h3) {
  font-size: 1.1em;
}
.markdown-content :deep(h4) {
  font-size: 1em;
}

.markdown-content :deep(p) {
  margin: 0.7em 0;
}

.markdown-content :deep(ul),
.markdown-content :deep(ol) {
  margin: 0.7em 0;
  padding-left: 1.6em;
}
.markdown-content :deep(li) {
  margin: 0.3em 0;
}
.markdown-content :deep(li)::marker {
  color: #8f959e;
}
.markdown-content :deep(li > p) {
  margin: 0.2em 0;
}

.markdown-content :deep(blockquote) {
  margin: 0.9em 0;
  padding: 8px 14px;
  border-left: 3px solid #667eea;
  border-radius: 0 8px 8px 0;
  background: linear-gradient(90deg, rgba(102, 126, 234, 0.08), rgba(118, 75, 162, 0.03));
  color: #4e5969;
}
.markdown-content :deep(blockquote > *:first-child) {
  margin-top: 0;
}
.markdown-content :deep(blockquote > *:last-child) {
  margin-bottom: 0;
}

/* 行内代码 */
.markdown-content :deep(:not(pre) > code) {
  padding: 2px 6px;
  border-radius: 6px;
  background: rgba(175, 184, 193, 0.2);
  color: #cf222e;
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, 'Monaco', 'Menlo', monospace;
  font-size: 0.88em;
  white-space: break-spaces;
}

/* 代码块 */
.markdown-content :deep(.code-block) {
  margin: 0.9em 0;
  border-radius: 10px;
  overflow: hidden;
  background: #0d1117;
  border: 1px solid #21262d;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12);
}
.markdown-content :deep(.code-block-header) {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 12px;
  background: #161b22;
  border-bottom: 1px solid #21262d;
}
.markdown-content :deep(.code-block-lang) {
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, 'Monaco', 'Menlo', monospace;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #8b949e;
}
.markdown-content :deep(.code-copy-btn) {
  padding: 2px 10px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: #8b949e;
  font-size: 12px;
  cursor: pointer;
  transition: background-color 0.15s, color 0.15s;
}
.markdown-content :deep(.code-copy-btn:hover) {
  background: rgba(110, 118, 129, 0.25);
  color: #e6edf3;
}
.markdown-content :deep(.code-copy-btn.is-copied) {
  color: #3fb950;
}
.markdown-content :deep(pre.hljs) {
  margin: 0;
  padding: 12px 14px;
  overflow-x: auto;
  background: transparent;
  border-radius: 0;
}
.markdown-content :deep(pre.hljs code) {
  padding: 0;
  background: transparent;
  color: #e6edf3;
  font-family: 'JetBrains Mono', 'Fira Code', Consolas, 'Monaco', 'Menlo', monospace;
  font-size: 12.5px;
  line-height: 1.65;
  white-space: pre;
}
.markdown-content :deep(pre.hljs::-webkit-scrollbar) {
  height: 8px;
}
.markdown-content :deep(pre.hljs::-webkit-scrollbar-thumb) {
  background: #30363d;
  border-radius: 4px;
}

/* 代码高亮配色（GitHub Dark 风格） */
.markdown-content :deep(.hljs-comment),
.markdown-content :deep(.hljs-quote) {
  color: #8b949e;
  font-style: italic;
}
.markdown-content :deep(.hljs-keyword),
.markdown-content :deep(.hljs-selector-tag),
.markdown-content :deep(.hljs-literal),
.markdown-content :deep(.hljs-doctag),
.markdown-content :deep(.hljs-type) {
  color: #ff7b72;
}
.markdown-content :deep(.hljs-string),
.markdown-content :deep(.hljs-regexp),
.markdown-content :deep(.hljs-meta .hljs-string) {
  color: #a5d6ff;
}
.markdown-content :deep(.hljs-number),
.markdown-content :deep(.hljs-symbol),
.markdown-content :deep(.hljs-bullet) {
  color: #79c0ff;
}
.markdown-content :deep(.hljs-title),
.markdown-content :deep(.hljs-section),
.markdown-content :deep(.hljs-selector-class),
.markdown-content :deep(.hljs-selector-id),
.markdown-content :deep(.hljs-selector-pseudo) {
  color: #d2a8ff;
  font-weight: 600;
}
.markdown-content :deep(.hljs-attr),
.markdown-content :deep(.hljs-attribute),
.markdown-content :deep(.hljs-variable),
.markdown-content :deep(.hljs-template-variable) {
  color: #79c0ff;
}
.markdown-content :deep(.hljs-name),
.markdown-content :deep(.hljs-tag) {
  color: #7ee787;
}
.markdown-content :deep(.hljs-built_in),
.markdown-content :deep(.hljs-class .hljs-title) {
  color: #ffa657;
}
.markdown-content :deep(.hljs-meta) {
  color: #8b949e;
}
.markdown-content :deep(.hljs-deletion) {
  background: rgba(248, 81, 73, 0.15);
}
.markdown-content :deep(.hljs-addition) {
  background: rgba(46, 160, 67, 0.15);
}
.markdown-content :deep(.hljs-emphasis) {
  font-style: italic;
}
.markdown-content :deep(.hljs-strong) {
  font-weight: 700;
}

/* 表格 */
.markdown-content :deep(.table-wrapper) {
  margin: 0.9em 0;
  overflow-x: auto;
}
.markdown-content :deep(table) {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  border: 1px solid #eaecf0;
  border-radius: 8px;
  overflow: hidden;
  font-size: 13px;
}
.markdown-content :deep(table th),
.markdown-content :deep(table td) {
  padding: 8px 12px;
  text-align: left;
  border-bottom: 1px solid #eaecf0;
}
.markdown-content :deep(table th) {
  background: #f7f8fa;
  font-weight: 600;
  color: #1f2329;
}
.markdown-content :deep(table tr:last-child td) {
  border-bottom: none;
}
.markdown-content :deep(table tbody tr:nth-child(even)) {
  background: #fafbfc;
}

.markdown-content :deep(a) {
  color: #1677ff;
  text-decoration: none;
  border-bottom: 1px solid transparent;
  transition: border-color 0.15s;
}
.markdown-content :deep(a:hover) {
  border-bottom-color: #1677ff;
}
.markdown-content :deep(img) {
  max-width: 100%;
  height: auto;
  border-radius: 8px;
  margin: 0.5em 0;
  box-shadow: 0 2px 12px rgba(15, 23, 42, 0.08);
}
.markdown-content :deep(strong) {
  font-weight: 600;
  color: #1f2329;
}
.markdown-content :deep(del) {
  color: #8f959e;
}
.markdown-content :deep(hr) {
  border: none;
  border-top: 1px dashed #e5e6eb;
  margin: 1.2em 0;
}
</style>
