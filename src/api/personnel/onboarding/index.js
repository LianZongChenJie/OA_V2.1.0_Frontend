import request from '@/utils/request'

// 入职申请分页查询
export function getPageList(query) {
  return request({
    url: '/personnel/entry/list',
    method: 'get',
    params: query
  })
}

// 入职申请详情
export function getDetail(id) {
  return request({
    url: '/personnel/onboarding/detail/' + id,
    method: 'get'
  })
}

// 新增入职申请
export function add(data) {
  return request({
    url: '/personnel/entry/add',
    method: 'post',
    data: data
  })
}

// 确认入职
export function confirmEntry(data) {
  return request({
    url: '/personnel/entry/confirm-entry',
    method: 'post',
    data: data
  })
}

// 提交审批（入职模块专用）：后端文档接口 /api/flow/submitCheck
// 公共封装 submitToFlow 走的是网关路径 /basicdata/check/submitCheck，
// 入职模块按后端契约直接使用 /api/flow/submitCheck，避免影响其他审批模块
export function submitCheck(data) {
  return request({
    url: '/api/flow/submitCheck',
    method: 'post',
    data: data
  })
}

// 审批操作（入职模块专用）：后端文档接口 /api/flow/flowCheck
// check: 1 通过 / 2 驳回 / 3 撤销，checkName 固定 entry_apply
// 公共封装 flowCheck 走的是网关路径 /basicdata/check/flowCheck，
// 入职模块按后端契约直接使用 /api/flow/flowCheck，避免影响其他审批模块
export function flowCheck(data) {
  return request({
    url: '/api/flow/flowCheck',
    method: 'post',
    data: data
  })
}

// 修改入职申请
export function edit(data) {
  return request({
    url: '/personnel/onboarding/update',
    method: 'post',
    data: data
  })
}

// 删除入职申请
export function del(ids) {
  return request({
    url: '/personnel/onboarding/delete/' + ids,
    method: 'delete'
  })
}

// 导出入职申请
export function exportData(query) {
  return request({
    url: '/personnel/onboarding/export',
    method: 'get',
    params: query,
    responseType: 'blob'
  })
}
