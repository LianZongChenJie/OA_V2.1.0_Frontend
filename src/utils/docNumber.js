import { generate, saveGeneratedNo } from '@/api/administration/docNumber'

/**
 * 从生成接口响应中提取编码字符串
 * 兼容直接返回字符串、{ name } / { docNo } / { data } 等结构，
 * 并排除业务状态码 code: 200 被误当成编码
 */
function pickCode(res) {
  if (typeof res === 'string') return res.trim()
  if (!res || typeof res !== 'object') return ''

  const payload = res.data && typeof res.data === 'object' ? res.data : res
  const candidates = [
    payload.name,
    payload.docNo,
    payload.no,
    payload.docNum,
    typeof res.data === 'string' ? res.data : '',
    typeof payload.code === 'string' ? payload.code : '',
  ]

  for (const value of candidates) {
    if (typeof value === 'string') {
      const code = value.trim()
      if (code && code !== '200') return code
    }
  }
  return ''
}

/**
 * 新增单据时按文号规则默认生成编码
 * @param {Object} params { title }，按文号规则名称匹配，由各业务页面提供
 * @returns {Promise<string>} 生成的编码；失败时返回空串，不阻断新增弹窗（用户仍可手输）
 */
export async function fetchGeneratedCode(params = {}) {
  try {
    const res = await generate({ ...params })
    return pickCode(res)
  } catch (error) {
    console.warn('[docNumber] 生成编码失败：', error)
    return ''
  }
}

/** 从保存接口响应中提取业务 id */
function pickBusinessId(res) {
  if (res === undefined || res === null) return ''
  if (typeof res === 'number' || typeof res === 'string') return res
  if (typeof res === 'object') {
    if (res.id !== undefined && res.id !== null) return res.id
    if (res.data !== undefined && res.data !== null) return pickBusinessId(res.data)
  }
  return ''
}

/**
 * 保存业务单据成功后，将生成的编号与该单据关联（PUT /system/docNumRule/no）
 * @param {Object} options
 * @param {*} options.res 保存接口的返回结果，用于提取 businessId
 * @param {string} options.name 编号（表单最终提交的编码）
 * @param {string} options.businessName 获取规则时的 title
 */
export async function bindGeneratedNo({ res, name, businessName }) {
  const rawId = pickBusinessId(res)
  const businessId = rawId !== '' && Number.isFinite(Number(rawId)) ? Number(rawId) : rawId
  if (!businessId || !name || !businessName) {
    console.warn('[docNumber] 关联文号参数不完整：', { res, name, businessName })
    return false
  }
  try {
    await saveGeneratedNo({
      name: String(name),
      businessId,
      businessName: String(businessName),
    })
    return true
  } catch (error) {
    console.warn('[docNumber] 关联文号失败：', error)
    return false
  }
}
