<template>
  <div v-if="visible" ref="watermarkRef" class="watermark-container" :style="watermarkStyle" />
</template>

<script setup>
import useUserStore from '@/store/modules/user'

const userStore = useUserStore()
const watermarkRef = ref(null)
const backgroundImage = ref('')
const backgroundSize = ref('320px 140px')

const visible = computed(() => Boolean(userStore.name || userStore.nickName))

// 水印内容：姓名 + 登录账号，单行展示（去重后以空格分隔）
const watermarkText = computed(() => {
  const parts = [userStore.nickName, userStore.name].filter(Boolean)
  return [...new Set(parts)].join(' ')
})

const watermarkStyle = computed(() => ({
  backgroundImage: backgroundImage.value,
  backgroundSize: backgroundSize.value
}))

function drawWatermark() {
  const text = watermarkText.value
  if (!text) {
    backgroundImage.value = ''
    return
  }

  const fontSize = 18
  const height = 180
  const rotate = (-20 * Math.PI) / 180
  const font = `${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`
  const dpr = window.devicePixelRatio || 1

  // 根据文字宽度动态计算水印块宽度，保证单行完整且不与相邻水印重叠
  const measureCtx = document.createElement('canvas').getContext('2d')
  measureCtx.font = font
  const width = Math.ceil(measureCtx.measureText(text).width + 160)

  // 画布容纳两行，第二行偏移半个块宽，平铺后形成隔行错位
  const canvasWidth = width * 2
  const canvasHeight = height * 2
  const canvas = document.createElement('canvas')
  canvas.width = canvasWidth * dpr
  canvas.height = canvasHeight * dpr

  const ctx = canvas.getContext('2d')
  ctx.scale(dpr, dpr)

  function drawText(centerX, centerY) {
    ctx.save()
    ctx.translate(centerX, centerY)
    ctx.rotate(rotate)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = font
    ctx.fillStyle = 'rgba(128, 128, 128, 0.12)'
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }

  // 第一行：两个完整水印块
  drawText(width / 2, height / 2)
  drawText(width * 1.5, height / 2)
  // 第二行：整体左移半个块宽；边界处补画，保证平铺拼接完整
  drawText(0, height * 1.5)
  drawText(width, height * 1.5)
  drawText(canvasWidth, height * 1.5)

  backgroundImage.value = `url(${canvas.toDataURL('image/png')})`
  backgroundSize.value = `${canvasWidth}px ${canvasHeight}px`
}

let observer = null
let parentEl = null

onMounted(() => {
  drawWatermark()
  window.addEventListener('resize', drawWatermark)

  // 防止水印节点被直接从 DOM 中删除
  parentEl = watermarkRef.value?.parentNode
  if (parentEl) {
    observer = new MutationObserver(() => {
      if (watermarkRef.value && !watermarkRef.value.isConnected && parentEl.isConnected) {
        parentEl.appendChild(watermarkRef.value)
      }
    })
    observer.observe(parentEl, { childList: true })
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', drawWatermark)
  observer?.disconnect()
})

watch(watermarkText, drawWatermark)
</script>

<style lang="scss" scoped>
.watermark-container {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 9999;
  pointer-events: none;
  background-repeat: repeat;
  user-select: none;
}
</style>
