import request from '@/utils/request'

// 入职申请分页查询
export function getPageList(query) {
  return request({
    url: '/personnel/entry/list',
    method: 'get',
    params: query
  })
}

// 入职申请详情（后端路由前缀 /personnel/entry）
export function getDetail(id) {
  return request({
    url: '/personnel/entry/detail/' + id,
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

// 提交审批 / 审批操作统一走公共审批接口（@/api/common/approval）：
//   submitToFlow -> POST /basicdata/check/submitCheck
//   approval     -> PUT  /basicdata/check （checkStatus: 1通过 2驳回 3撤销，靠 flowId 定位业务表）
// 与请假等其他模块保持一致，入职模块不再单独封装 /api/flow/* 路径。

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
    url: '/personnel/entry/delete/' + ids,
    method: 'delete'
  })
}

// 导出入职申请（后端暂未实现该路由，接口就绪前会 404）
export function exportData(query) {
  return request({
    url: '/personnel/entry/export',
    method: 'get',
    params: query,
    responseType: 'blob'
  })
}
