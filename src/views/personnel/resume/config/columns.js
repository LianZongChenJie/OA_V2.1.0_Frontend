import { listUser } from '@/api/system/user.js';
import { getPageList } from '@/api/base/hr/careProgram/index.js';

// 搜索表单
export const queryForm = {
  status: '',
  ageMin: '',
  ageMax: '',
  education: '',
  graduateYearMin: '',
  graduateYearMax: ''
};

// 列表列配置
export const columns = [
  {
    fieldName: 'id',
    label: 'ID号',
    width: "6%",
    minWidth: 80,
    align: 'center',
  },
  {
    fieldName: 'name',
    label: '姓名',
    width: "10%",
    minWidth: 100,
    align: 'center',
    searchable: {
      type: 'input',
      fieldName: 'name',
      placeholder: '请输入',
      label: '姓名',
      order: 1,
    },
  },
  {
    fieldName: 'sex',
    label: '性别',
    width: "6%",
    minWidth: 80,
    align: 'center',
  },
  {
    fieldName: 'status',
    label: '面试结果',
    width: "6%",
    minWidth: 100,
    align: 'center',
    slot: 'status',
    searchable: {
      type: 'select',
      dictKey: 'resume_status',
      placeholder: '请选择状态',
      label: '简历状态',
      order: 2,
    },
  },
  {
    fieldName: 'customerName',
    label: '客户名称',
    width: "10%",
    minWidth: 180,
    align: 'center',
  },
  {
    fieldName: 'entryProjectName',
    label: '项目名称',
    width: "10%",
    minWidth: 180,
    align: 'center',
  },
  {
    fieldName: 'recommenderName',
    label: '推荐人',
    width: "10%",
    minWidth: 120,
    align: 'center',
  },
  {
    fieldName: 'phone',
    label: '手机号',
    width: "14%",
    minWidth: 120,
    align: 'center',
  },
  {
    fieldName: 'city',
    label: '所在城市',
    width: "auto",
    minWidth: 180,
    align: 'center',
  },
  {
    fieldName: 'age',
    label: '年龄',
    width: "6%",
    minWidth: 80,
    align: 'center',
    searchable: {
      type: 'numberRange',
      fieldName: 'ageRange',
      placeholder: ['最小年龄', '最大年龄'],
      label: '年龄段',
      searchKey: ['ageMin', 'ageMax'],
      order: 3,
    },
  },
  
  {
    fieldName: 'education',
    label: '最高学历',
    width: "8%",
    minWidth: 100,
    align: 'center',
    searchable: {
      type: 'select',
      dictKey: 'highest_degree',
      placeholder: '请选择学历',
      label: '学历',
      order: 4,
    },
  },
  {
    fieldName: 'graduateSchool',
    label: '毕业院校',
    width: "10%",
    minWidth: 120,
    align: 'center',
  },
  {
    fieldName: 'graduateYear',
    label: '毕业年份',
    width: "8%",
    minWidth: 100,
    align: 'center',
    searchable: {
      type: 'yearrange',
      fieldName: 'graduateYearRange',
      placeholder: '毕业年份',
      label: '毕业年限',
      searchKey: ['graduateYearMin', 'graduateYearMax'],
      dateFormat: 'YYYY',
      order: 5,
    },
  },
  {
    fieldName: 'remark',
    label: '备注',
    width: "8%",
    minWidth: 100,
    align: 'center',
  },
];

// 头部按钮
export const getHeaderButs = (onAdd, onDownloadTemplate) => [
  {
    label: '添加简历',
    type: 'success',
    icon: 'plus',
    size: 'default',
    onClick: onAdd
  },
  {
    label: '下载简历模版',
    type: 'warning',
    icon: 'download',
    size: 'default',
    onClick: onDownloadTemplate
  }
];

// 推荐简历按钮显示条件：初始 / 未通过（已释放为历史数据，不再允许推荐）
const showRecommendBtn = (row) => ['0', '3'].includes(String(row.status));

// 操作列生成函数
export const getOperationColumn = (onEdit, onView, onDelete, onInterviewResult, onEntry, onRecommend, onRelease) => ({
  label: '操作',
  width: 220,
  fixed: 'right',
  show: true,
  actions: [
    {
      label: '简历编辑',
      type: 'success',
      size: 'small',
      // 初始 / 已投递 / 已通过 / 未通过；已入职、已释放均不可编辑
      isShow: row => ['0', '1', '2', '3'].includes(String(row.status)),
      onClick: row => onEdit?.(row),
      icon: 'edit'
    },
    {
      label: '简历查看',
      type: 'primary',
      size: 'small',
      onClick: row => onView?.(row),
      icon: 'eye-open'
    },
    {
      label: '推荐简历',
      type: 'primary',
      size: 'small',
      isShow: row => showRecommendBtn(row),
      onClick: row => onRecommend?.(row),
      icon: 'recommend'
    },
    // {
    //   label: '删除简历',
    //   type: 'info',
    //   size: 'small',
    //   isShow: row => showRecommendBtn(row),
    //   onClick: row => onDelete?.(row),
    //   icon: 'delete'
    // },
    {
      label: '面试结果',
      type: 'warning',
      size: 'small',
      isShow: row => row.status == 1,
      onClick: row => onInterviewResult?.(row),
      icon: 'pass'
    },
    // 确认入职统一走「入职申请」模块，简历库不再提供该入口（保留配置便于后续恢复）
    // {
    //   label: '正式入场',
    //   type: 'danger',
    //   size: 'small',
    //   isShow: row => row.status == 2,
    //   onClick: row => onEntry?.(row),
    //   icon: 'onboarding'
    // },

    {
      label: '释放简历',
      type: 'warning',
      size: 'small',
      // 已投递 / 已通过 / 未通过；移除「已入职」
      isShow: row => ['1', '2', '3'].includes(String(row.status)),
      onClick: row => onRelease?.(row),
      icon: 'component'
    },
  ]
});

export const basicSearchFields = columns
  .filter(col => col.searchable && col.show !== false && (col.searchable.order <= 4))
  .map(col => ({
    ...col.searchable,
    field: col.searchable.fieldName || col.fieldName
  }))
  .sort((a, b) => (a.order || 0) - (b.order || 0));

export const advancedSearchFields = columns
  .filter(col => col.searchable && col.show !== false)
  .map(col => ({
    ...col.searchable,
    field: col.searchable.fieldName || col.fieldName
  }))
  .sort((a, b) => (a.order || 0) - (b.order || 0));

export const allSearchFields = columns
  .filter(col => col.searchable)
  .map(col => ({
    ...col.searchable,
    field: col.searchable.fieldName || col.fieldName
  }))
  .sort((a, b) => (a.order || 0) - (b.order || 0));

export default {
  columns,
  getHeaderButs,
  getOperationColumn,
  basicSearchFields,
  advancedSearchFields,
  allSearchFields,
  queryForm
};