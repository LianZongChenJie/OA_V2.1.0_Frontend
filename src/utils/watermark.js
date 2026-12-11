import useUserStore from '@/store/modules/user'

const CONTAINER_CLASS = 'oa-watermark'
let lastText = ''
let timer = null

function getText() {
  try {
    const store = useUserStore()
    const parts = [store.nickName, store.name].filter(Boolean)
    return [...new Set(parts)].join(' ')
  } catch {
    return ''
  }
}

function ensureContainer() {
  let el = document.querySelector(`.${CONTAINER_CLASS}`)
  if (el) return el

  el = document.createElement('div')
  el.className = CONTAINER_CLASS
  Object.assign(el.style, {
    position: 'fixed',
    top: '0',
    right: '0',
    bottom: '0',
    left: '0',
    zIndex: '9999',
    pointerEvents: 'none',
    overflow: 'hidden',
    userSelect: 'none'
  })
  document.body.appendChild(el)
  return el
}

function removeContainer() {
  document.querySelector(`.${CONTAINER_CLASS}`)?.remove()
}

function render(text) {
  const container = ensureContainer()
  container.replaceChildren()

  const colWidth = 460
  const rowHeight = 180
  const cols = Math.ceil((window.innerWidth || 3840) / colWidth) + 2
  const rows = Math.ceil((window.innerHeight || 2160) / rowHeight) + 2

  for (let r = -1; r < rows; r++) {
    const offsetX = Math.abs(r) % 2 === 0 ? 0 : colWidth / 2
    for (let c = -1; c < cols; c++) {
      const span = document.createElement('span')
      span.textContent = text
      Object.assign(span.style, {
        position: 'absolute',
        left: `${c * colWidth + offsetX}px`,
        top: `${r * rowHeight}px`,
        whiteSpace: 'nowrap',
        fontSize: '18px',
        color: 'rgba(128, 128, 128, 0.12)',
        transform: 'translate(-50%, -50%) rotate(-20deg)'
      })
      container.appendChild(span)
    }
  }
}

function check() {
  const text = getText()
  if (text === lastText) return

  lastText = text
  if (text) {
    render(text)
  } else {
    removeContainer()
  }
}

export function initWatermark() {
  check()
  if (!timer) {
    timer = setInterval(check, 300)
    window.addEventListener('resize', () => {
      if (lastText) render(lastText)
    })
  }
}
