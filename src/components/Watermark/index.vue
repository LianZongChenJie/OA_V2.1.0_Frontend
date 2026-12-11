<template>
  <Teleport to="body">
    <div class="watermark-container">
      <span
        v-for="(item, index) in watermarkItems"
        :key="index"
        class="watermark-item"
        :style="{ left: `${item.left}px`, top: `${item.top}px` }"
      >{{ watermarkText }}</span>
    </div>
  </Teleport>
</template>

<script setup>
import { useWindowSize } from '@vueuse/core'
import useUserStore from '@/store/modules/user'

const userStore = useUserStore()
const { width, height } = useWindowSize()

// 水印内容：姓名 + 登录账号，单行展示（去重后以空格分隔）
const watermarkText = computed(() => {
  const parts = [userStore.nickName, userStore.name].filter(Boolean)
  return [...new Set(parts)].join(' ')
})

// 由 Vue 响应式直接渲染水印节点，数据一就绪 DOM 就存在，不依赖绘制时机
const watermarkItems = computed(() => {
  if (!watermarkText.value) return []

  const colWidth = 460
  const rowHeight = 180
  const cols = Math.ceil(width.value / colWidth) + 2
  const rows = Math.ceil(height.value / rowHeight) + 2
  const items = []

  for (let r = -1; r < rows; r++) {
    const offsetX = Math.abs(r) % 2 === 0 ? 0 : colWidth / 2
    for (let c = -1; c < cols; c++) {
      items.push({ left: c * colWidth + offsetX, top: r * rowHeight })
    }
  }
  return items
})
</script>

<style lang="scss" scoped>
.watermark-container {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 9999;
  overflow: hidden;
  pointer-events: none;
  user-select: none;
}

.watermark-item {
  position: absolute;
  white-space: nowrap;
  font-size: 18px;
  color: rgba(128, 128, 128, 0.12);
  transform: translate(-50%, -50%) rotate(-20deg);
}
</style>
