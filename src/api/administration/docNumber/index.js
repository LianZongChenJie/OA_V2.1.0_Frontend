import request from '@/utils/request'

const BASE_URL = '/system/docNumRule'

// 文号规则分页列表（GET /system/docNumRule/list）
export function getPageList(query) {
  const params = {
    title: '',
    cate: '',
    status: '',
    ...query,
  }
  // 契约要求筛选参数为 string，空值统一以空串传递
  Object.keys(params).forEach((key) => {
    if (params[key] === undefined || params[key] === null) {
      params[key] = ''
    }
  })
  return request({
    url: `${BASE_URL}/list`,
    method: 'get',
    params
  })
}

// 新增文号规则（POST /system/docNumRule）
export function add(data) {
  return request({
    url: BASE_URL,
    method: 'post',
    data
  })
}

// 编辑文号规则（PUT /system/docNumRule）
export function edit(data) {
  return request({
    url: BASE_URL,
    method: 'put',
    data
  })
}

// 启用/禁用文号规则（PUT /system/docNumRule/set）
export function updateStatus(id, status) {
  return request({
    url: `${BASE_URL}/set`,
    method: 'put',
    data: { id: String(id), status: String(status) }
  })
}

// 删除文号规则（DELETE /system/docNumRule/{id}）
export function del(id) {
  return request({
    url: `${BASE_URL}/${id}`,
    method: 'delete'
  })
}

// 已生成的文号分页列表（GET /system/docNumRule/no/list）
export function getGeneratedList(query) {
  return request({
    url: `${BASE_URL}/no/list`,
    method: 'get',
    params: query
  })
}

// 按规则生成文号（POST /system/docNumRule/generate）
// 入参按接口示例：{ ruleId, businessTable, businessId }
export function generate(data) {
  return request({
    url: `${BASE_URL}/generate`,
    method: 'post',
    data
  })
}
