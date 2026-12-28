import request from '@/utils/request'
import mock from './mock'

// 后端接口已就绪，关闭 mock，全部走真实后端。
const USE_MOCK = false

const resolve = (mockFn, config) => (USE_MOCK ? mockFn() : request(config))

// 财务统计仅展示审批通过的数据，回款、付款按关联单据的审批状态过滤。
const approvedQuery = (query = {}) => ({ ...query, checkStatus: 2 })

export function getLoanRecordPage(query) {
  return resolve(
      () => mock.getPage('loan', query),
      { url: '/finance/loan/list', method: 'get', params: approvedQuery(query) }
  )
}

export function getLoanRecordSummary(query) {
  return resolve(
      () => mock.getSummary('loan', query),
      { url: '/finance/loan/summary', method: 'get', params: approvedQuery(query) }
  )
}

export function getLoanRecordDetail(id) {
  return resolve(
      () => mock.getDetail('loan', id),
      { url: `/finance/loan/detail/${id}`, method: 'get' }
  )
}

export function exportLoanRecord(query) {
  return resolve(
      () => mock.exportRows('loan', query),
      { url: '/finance/loan/export', method: 'get', params: approvedQuery(query), responseType: 'blob' }
  )
}

export function markLoanPaid(id, payName) {
  return resolve(
      () => mock.updateLoan('pay', id, payName),
      { url: '/finance/loan/pay', method: 'put', data: { id, payName } }
  )
}

export function markLoanReturned(id) {
  return resolve(
      () => mock.updateLoan('back', id),
      { url: '/finance/loan/back', method: 'put', data: { id } }
  )
}

export function getExpenseRecordPage(query) {
  return resolve(
      () => mock.getPage('expense', query),
      { url: '/finance/expense/list', method: 'get', params: approvedQuery(query) }
  )
}

export function getExpenseRecordSummary(query) {
  return resolve(
      () => mock.getSummary('expense', query),
      { url: '/finance/expense/summary', method: 'get', params: approvedQuery(query) }
  )
}

export function getExpenseRecordDetail(id) {
  return resolve(
      () => mock.getDetail('expense', id),
      { url: `/finance/expense/detail/${id}`, method: 'get' }
  )
}

export function exportExpenseRecord(query) {
  return resolve(
      () => mock.exportRows('expense', query),
      { url: '/finance/expense/export', method: 'get', params: approvedQuery(query), responseType: 'blob' }
  )
}

export function markExpensePaid(id) {
  return request({ url: '/finance/expense/pay', method: 'put', data: { id } })
}

export function getInvoiceRecordPage(query) {
  return resolve(
      () => mock.getPage('invoice', query),
      { url: '/finance/invoice/list', method: 'get', params: approvedQuery(query) }
  )
}

export function getInvoiceRecordSummary(query) {
  return resolve(
      () => mock.getSummary('invoice', query),
      { url: '/finance/invoice/summary', method: 'get', params: approvedQuery(query) }
  )
}

export function getInvoiceRecordDetail(id) {
  return resolve(
      () => mock.getDetail('invoice', id),
      { url: `/finance/invoice/detail/${id}`, method: 'get' }
  )
}

export function exportInvoiceRecord(query) {
  return resolve(
      () => mock.exportRows('invoice', query),
      { url: '/finance/invoice/export', method: 'get', params: approvedQuery(query), responseType: 'blob' }
  )
}

export function getTicketRecordPage(query) {
  return resolve(
      () => mock.getPage('ticket', query),
      { url: '/finance/ticket/list', method: 'get', params: approvedQuery(query) }
  )
}

export function getTicketRecordSummary(query) {
  return resolve(
      () => mock.getSummary('ticket', query),
      { url: '/finance/ticket/summary', method: 'get', params: approvedQuery(query) }
  )
}

export function getTicketRecordDetail(id) {
  return resolve(
      () => mock.getDetail('ticket', id),
      { url: `/finance/ticket/detail/${id}`, method: 'get' }
  )
}

export function exportTicketRecord(query) {
  return resolve(
      () => mock.exportRows('ticket', query),
      { url: '/finance/ticket/export', method: 'get', params: approvedQuery(query), responseType: 'blob' }
  )
}

export function getIncomeRecordPage(query) {
  return resolve(
      () => mock.getPage('income', query),
      { url: '/finance/income/list', method: 'get', params: approvedQuery(query) }
  )
}

export function getIncomeRecordSummary(query) {
  return resolve(
      () => mock.getSummary('income', query),
      { url: '/finance/income/summary', method: 'get', params: approvedQuery(query) }
  )
}

export function getIncomeRecordDetail(id) {
  return resolve(
      () => mock.getDetail('income', id),
      { url: `/finance/income/detail/${id}`, method: 'get' }
  )
}

export function exportIncomeRecord(query) {
  return resolve(
      () => mock.exportRows('income', query),
      { url: '/finance/income/export', method: 'get', params: approvedQuery(query), responseType: 'blob' }
  )
}

export function getPaymentRecordPage(query) {
  return resolve(
      () => mock.getPage('payment', query),
      { url: '/finance/payment/list', method: 'get', params: approvedQuery(query) }
  )
}

export function getPaymentRecordSummary(query) {
  return resolve(
      () => mock.getSummary('payment', query),
      { url: '/finance/payment/summary', method: 'get', params: approvedQuery(query) }
  )
}

export function getPaymentRecordDetail(id) {
  return resolve(
      () => mock.getDetail('payment', id),
      { url: `/finance/payment/detail/${id}`, method: 'get' }
  )
}

export function exportPaymentRecord(query) {
  return resolve(
      () => mock.exportRows('payment', query),
      { url: '/finance/payment/export', method: 'get', params: approvedQuery(query), responseType: 'blob' }
  )
}
