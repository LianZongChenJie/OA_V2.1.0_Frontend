import request from '@/utils/request'

// 获取销售合同分页列表
export function getPageList(query) {
  return request({
    url: '/system/contract/list',
    method: 'get',
    params: query
  })
}

// 新增销售合同
export function add(data) {
  return request({
    url: '/system/contract',
    method: 'post',
    data: data
  })
}

// 新增/编辑销售合同并直接提交审批
export function addAndSubmit(data) {
  return request({
    url: '/system/contract/addAndSubmit',
    method: 'post',
    data: data
  })
}

// 修改销售合同
export function edit(data) {
  return request({
    url: '/system/contract',
    method: 'put',
    data: data
  })
}

// 删除销售合同
export function del(id) {
  return request({
    url: '/system/contract/' + id,
    method: 'delete'
  })
}

// 获取销售合同详情
export function getDetail(id) {
  return request({
    url: '/system/contract/' + id,
    method: 'get'
  })
}

// 合同归档操作
export function archive(data) {
  return request({
    url: '/system/purchase/archive',
    method: 'put',
    params: data
  })
}
// 合同终止操作
export function stop(data) {
  return request({
    url: '/contract/api/setStop',
    method: 'post',
    data
  })
}

// 合同作废操作
export function invalid(data) {
  return request({
    url: '/contract/api/setVoid',
    method: 'post',
    data
  })
}
