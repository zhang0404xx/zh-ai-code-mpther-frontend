<template>
  <a-layout-footer class="footer">
    <p class="copyright">
      <a
        href="https://www.codefather.cn"
        target="_blank"
        rel="noopener noreferrer"
        class="author-link"
      >
        编程导航原创项目 by 程序员鱼皮
      </a>
    </p>
  </a-layout-footer>
</template>

<script setup>
</script>

<style scoped>
/* 始终固定在页面底部 */
.footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 100;
  background: #fff;
  text-align: center;
  padding: 16px;
  border-top: 1px solid #f0f0f0;
}

.copyright {
  margin: 0;
  color: #666;
  font-size: 14px;
}

.author-link {
  color: #666;
  text-decoration: none;
}

.author-link:hover {
  color: #1890ff;
}
</style>
