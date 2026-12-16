import request from '@/utils/request'

// 提交审批接口 将数据提交到审批流程中
export function submitToFlow(data) {
  return request({
    url: '/basicdata/check/submitCheck',
    method: 'post',
    data
  })
}
 
// 审批接口
export function approval(data) {
  return request({
    url: '/basicdata/check',
    method: 'put',
    data
  })
}

// 审批操作（通过/驳回/撤回）接口 /api/flow/flowCheck（网关路径 /basicdata/check/flowCheck）
// check: 1 通过 / 2 驳回 / 3 撤回
export function flowCheck(data) {
  return request({
    url: '/basicdata/check/flowCheck',
    method: 'post',
    data: data
  })
}

// 获取审批信息接口 /api/flow/getFlowNodes
export function getFlowNodes(data) {
  return request({
    url: '/basicdata/check/getFlowNodes',
    method: 'get',
    params: data
  }) 
}

