// 其他统计模块审批单导出打印，结构与样式参考 approvalPrint.js（借支审批单）
const escapeHtml = (value) => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;')

const now = () => new Date().toLocaleString('zh-CN', { hour12: false })

const fileDate = (value) => {
  const matched = String(value || '').match(/(\d{4})-(\d{2})-(\d{2})/)
  if (matched) return `${matched[1]}${matched[2]}${matched[3]}`
  return new Date().toISOString().slice(0, 10).replace(/-/g, '')
}

function cell(value, options = {}) {
  const { width, align = 'left', bold = false } = options
  const style = [
    width ? `width:${width};` : '',
    `text-align:${align};`,
    bold ? 'font-weight:600;' : ''
  ].join('')
  return `<td style="${style}">${escapeHtml(value ?? '-')}</td>`
}

function sectionRow(text) {
  return `<tr><td colspan="4" class="section">${escapeHtml(text)}</td></tr>`
}

function labelCell(value, width) {
  return `<td class="label" style="width:${width}">${escapeHtml(value)}</td>`
}

function row(leftLabel, leftValue, rightLabel, rightValue) {
  return `<tr>
    ${labelCell(leftLabel, '16%')}
    ${cell(leftValue, { width: '34%' })}
    ${labelCell(rightLabel, '16%')}
    ${cell(rightValue, { width: '34%' })}
  </tr>`
}

function fullRow(label, value) {
  return `<tr>
    ${labelCell(label, '16%')}
    <td colspan="3">${escapeHtml(value ?? '-')}</td>
  </tr>`
}

const applicantText = (data) => {
  const name = data?.adminName || data?.userName
  if (!name) return '-'
  return data.deptName ? `${name}（${data.deptName}）` : name
}

export function printStatApprovalSheet(data, exportUser, options = {}) {
  const { title = '', fields = [], dictOptions = {} } = options
  const sheetTitle = `${title.replace(/记录$/, '')}审批单`
  const approval = data?.approval || {}
  const records = approval.printRecords || approval.records || []

  const dictLabel = (dictKey, value) => {
    const matched = (dictOptions[dictKey] || []).find((item) => String(item.value) === String(value))
    return matched?.label
  }

  const fieldValue = (field) => {
    const raw = field.getValue ? field.getValue(data) : data?.[field.fieldName]
    if (raw === null || raw === undefined || raw === '') return '-'
    if (field.dictKey) {
      return dictLabel(field.dictKey, raw) || data?.[`${field.fieldName}Label`] || raw
    }
    if (typeof field.format === 'function') {
      const formatted = field.format(raw, data)
      return formatted === '' || formatted === null || formatted === undefined ? '-' : formatted
    }
    return raw
  }

  const detailRows = []
  let pending = []
  const flushPending = () => {
    if (!pending.length) return
    const [left, right] = pending
    detailRows.push(right
      ? row(left.label, fieldValue(left), right.label, fieldValue(right))
      : fullRow(left.label, fieldValue(left)))
    pending = []
  }
  for (const field of fields) {
    if (field.span === 2) {
      flushPending()
      detailRows.push(fullRow(field.label, fieldValue(field)))
    } else {
      pending.push(field)
      if (pending.length === 2) flushPending()
    }
  }
  flushPending()

  const recordRows = records.length
    ? records.map((item) => `<tr>
        ${cell(item.action, { align: 'center', width: '16%' })}
        ${cell(item.time, { align: 'center', width: '22%' })}
        ${cell(item.userName, { align: 'center', width: '16%' })}
        ${cell(item.opinion || '-', { width: '46%' })}
      </tr>`).join('')
    : `<tr><td colspan="4" style="text-align:center;color:#999">暂无审批记录</td></tr>`

  const applicant = data?.adminName || data?.userName || '申请人'
  const applyTime = data?.createTime || data?.applyTime
  const fileName = `${fileDate(applyTime)}${applicant}提交的${sheetTitle}_${Math.floor(Date.now() / 1000)}.pdf`
  const statusText = dictLabel('check_status', data?.checkStatus ?? approval.checkStatus)
    || data?.checkStatusLabel
    || approval.statusText

  const style = `
    @page { size: A4; margin: 16mm; }
    body { font-family: "Microsoft YaHei", Arial, sans-serif; color: #000; }
    h1 { text-align: center; font-size: 22px; margin: 0 0 18px; letter-spacing: 2px; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: 14px; }
    td, th { border: 1px solid #333; padding: 9px 10px; line-height: 1.5; vertical-align: middle; word-break: break-all; }
    .label { background: #f7f7f7; text-align: center; white-space: nowrap; }
    .section { background: #f2f2f2; text-align: center; font-weight: 600; letter-spacing: 1px; }
    .footer { margin-top: 14px; display: flex; justify-content: space-between; font-size: 13px; }
  `

  const body = `
    <h1>${escapeHtml(sheetTitle)}</h1>
    <table>
      ${detailRows.join('')}
      ${sectionRow('审批信息')}
      ${row('申请人', applicantText(data), '申请时间', applyTime)}
      ${row('审核状态', statusText, '抄送人', approval.copyUser)}
      ${sectionRow('审批记录')}
      <tr>
        <th class="label">审批节点</th>
        <th class="label">审批时间</th>
        <th class="label">处理人</th>
        <th class="label">审批意见</th>
      </tr>
      ${recordRows}
    </table>
    <div class="footer">
      <span>导出人员：${escapeHtml(exportUser || '-')}</span>
      <span>导出时间：${escapeHtml(now())}</span>
    </div>
  `

  const iframe = document.createElement('iframe')
  iframe.setAttribute('aria-hidden', 'true')
  iframe.style.cssText = 'position:fixed;left:-10000px;top:0;width:0;height:0;border:0;'
  document.body.appendChild(iframe)

  const iframeWindow = iframe.contentWindow
  const iframeDocument = iframeWindow?.document
  if (!iframeDocument) {
    iframe.remove()
    return false
  }

  const originalTitle = document.title
  let cleaned = false
  const cleanup = () => {
    if (cleaned) return
    cleaned = true
    document.title = originalTitle
    iframe.remove()
  }

  iframeDocument.title = fileName
  iframeDocument.head.innerHTML = `<meta charset="UTF-8"><style>${style}</style>`
  iframeDocument.body.innerHTML = body
  iframeWindow.onafterprint = cleanup
  document.title = fileName

  setTimeout(() => {
    try {
      iframeWindow.focus()
      iframeWindow.print()
    } catch (error) {
      console.error('打印审批单失败:', error)
      cleanup()
    }
  }, 100)

  return true
}
