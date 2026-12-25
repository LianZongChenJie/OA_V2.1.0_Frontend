/**
 * 文号配置列配置（字段与接口契约对齐 /system/docNumRule）
 */
import auth from '@/plugins/auth';

// 文号规则类型：1 发文 / 2 收文
export const CATE_OPTIONS = [
  { label: '发文', value: '1' },
  { label: '收文', value: '2' },
];

// 状态：0 禁用 / 1 启用
export const STATUS_OPTIONS = [
  { label: '启用', value: '1' },
  { label: '禁用', value: '0' },
];

export function formatOptionLabel(options, value) {
  if (value === undefined || value === null || value === '') return '';
  const item = options.find((option) => String(option.value) === String(value));
  return item ? item.label : '';
}

export const getColumns = () => [
  {
    fieldName: 'id',
    label: 'ID号',
    width: 80,
    minWidth: 80,
    align: 'center',
  },
  {
    fieldName: 'title',
    label: '文号规则名称',
    minWidth: 180,
    searchable: {
      type: 'input',
      fieldName: 'title',
      placeholder: '请输入文号规则名称',
      label: '文号规则名称',
      order: 0,
    },
  },
  {
    fieldName: 'cate',
    label: '文号规则类型',
    width: 140,
    minWidth: 120,
    align: 'center',
    searchable: {
      type: 'select',
      options: CATE_OPTIONS,
      fieldName: 'cate',
      placeholder: '请选择文号规则类型',
      label: '文号规则类型',
      order: 1,
    },
  },
  {
    fieldName: 'prefix',
    label: '文号规则前缀',
    minWidth: 140,
  },
  {
    fieldName: 'code',
    label: '文号规则编码',
    minWidth: 140,
  },
  {
    fieldName: 'startNo',
    label: '文号起始序号',
    width: 140,
    minWidth: 120,
    align: 'center',
  },
  {
    fieldName: 'businessTable',
    label: '数据表名',
    minWidth: 180,
  },
  {
    fieldName: 'status',
    label: '状态',
    width: 100,
    minWidth: 80,
    align: 'center',
    searchable: {
      type: 'select',
      options: STATUS_OPTIONS,
      fieldName: 'status',
      placeholder: '请选择状态',
      label: '状态',
      order: 2,
    },
  },
];

export const getHeaderButs = (onAdd) =>
  auth.hasPermi('administration:docNumber:add')
    ? [{ label: '新增', type: 'primary', icon: 'plus', size: 'default', onClick: onAdd }]
    : [];

export const getOperationColumn = (onGenerated, onEdit, onToggleStatus, onDelete) => ({
  label: '操作',
  width: 230,
  fixed: 'right',
  show: true,
  actions: [
    {
      label: '已生成的文号',
      type: 'primary',
      size: 'small',
      icon: 'eye-open',
      onClick: (row) => onGenerated && onGenerated(row),
    },
    {
      label: '编辑',
      type: 'success',
      size: 'small',
      icon: 'edit',
      isShow: () => auth.hasPermi('system:docNumRule:edit'),
      onClick: (row) => onEdit && onEdit(row),
    },
    {
      label: '禁用',
      type: 'danger',
      size: 'small',
      icon: 'lock',
      isShow: (row) => auth.hasPermi('system:docNumRule:edit') && Number(row.status) === 1,
      onClick: (row) => onToggleStatus && onToggleStatus(row),
    },
    {
      label: '启用',
      type: 'primary',
      size: 'small',
      icon: 'enable',
      isShow: (row) => auth.hasPermi('system:docNumRule:edit') && Number(row.status) === 0,
      onClick: (row) => onToggleStatus && onToggleStatus(row),
    },
    {
      // 暂隐藏删除操作，保留配置便于后续恢复
      label: '删除',
      type: 'danger',
      size: 'small',
      icon: 'delete',
      isShow: () => false,
      onClick: (row) => onDelete && onDelete(row),
    },
  ],
});

export default {
  CATE_OPTIONS,
  STATUS_OPTIONS,
  formatOptionLabel,
  getColumns,
  getHeaderButs,
  getOperationColumn,
};
