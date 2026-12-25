import {getPageList as getCustomerLevelList} from '@/api/base/customer/level';
import { getPageList as getChannelPageList } from '@/api/base/customer/channel';
import { getPageList as getIndustryTypePageList } from '@/api/base/customer/industryType';

export const columns = [
  {
    fieldName: 'id',
    label: 'ID号',
    width: 80,
    minWidth: 80,
    align: 'center',
  },
  {
    fieldName: 'grade',
    label: '客户等级',
    width: 120,
    minWidth: 100,
    align: 'center',
    searchable: {
      type: 'selectApi',
      searchParam: 'keywords',
      api: getCustomerLevelList,
      optionValue: 'id',
      optionLabel: 'title',
      fieldName: 'gradeId',
      placeholder: '请选择客户等级',
      label: '客户等级',
      order: 1,
    },
  },
  {
    fieldName: 'name',
    label: '客户名称',
    minWidth: 200,
    searchable: {
      type: 'input',
      fieldName: 'name',
      placeholder: '请输入客户名称',
      label: '客户名称',
      order: 2,
    },
  },
  {
    fieldName: 'customerStatus',
    label: '客户状态',
    width: 120,
    minWidth: 100,
    align: 'center',
    isDict: true,
    dict: 'customer_status',
    searchable: {
      type: 'select',
      fieldName: 'customerStatus',
      dictKey: 'customer_status',
      placeholder: '请选择客户状态',
      label: '客户状态',
      order: 3,
    },
  },
  // {
  //   fieldName: 'intentStatus',
  //   label: '客户意向',
  //   width: 120,
  //   minWidth: 100,
  //   align: 'center',
  //   isDict: true,
  //   dict: 'customer_intent_status',
  //   searchable: {
  //     type: 'select',
  //     fieldName: 'intentStatus',
  //     dictKey: 'customer_intent_status',
  //     placeholder: '请选择客户意向',
  //     label: '客户意向',
  //     order: 4,
  //   },
  // },
  {
    fieldName: 'contactName',
    label: '联系人',
    width: 120,
    minWidth: 100,
  },
  {
    fieldName: 'contactMobile',
    label: '联系电话',
    width: 130,
    minWidth: 120,
  },
  // {
  //   fieldName: 'followTimeStr',
  //   label: '最近跟进时间',
  //   width: 170,
  //   minWidth: 160,
  //   searchable: {
  //     type: 'dateRange',
  //     fieldName: 'followTime',
  //     placeholder: '选择跟进时间',
  //     label: '最近跟进时间',
  //     order: 5,
  //     searchKey: ['followTimeStart', 'followTimeEnd'],
  //   },
  // },
  // {
  //   fieldName: 'nextTimeStr',
  //   label: '下次跟进时间',
  //   width: 170,
  //   minWidth: 160,
  //   searchable: {
  //     type: 'dateRange',
  //     fieldName: 'nextTime',
  //     placeholder: '选择下次跟进时间',
  //     label: '下次跟进时间',
  //     order: 6,
  //     searchKey: ['nextTimeStart', 'nextTimeEnd'],
  //   },
  // },
  {
    fieldName: 'source',
    label: '来源渠道',
    width: 120,
    minWidth: 100,
    searchable: {
      type: 'selectApi',
      searchParam: 'keywords',
      api: getChannelPageList,
      optionValue: 'id',
      optionLabel: 'title',
      fieldName: 'sourceId',
      placeholder: '请选择来源渠道',
      label: '来源渠道',
      order: 7,
    },
  },
  {
    fieldName: 'taxNum',
    label: '纳税人识别号',
    width: 180,
    minWidth: 160,
  },
  {
    fieldName: 'taxBank',
    label: '开户行',
    width: 160,
    minWidth: 140,
  },
  {
    fieldName: 'taxBanksn',
    label: '银行账号',
    width: 160,
    minWidth: 140,
  },
  {
    fieldName: 'mobile',
    label: '联系方式',
    width: 130,
    minWidth: 120,
  },
  {
    fieldName: 'address',
    label: '联系地址',
    minWidth: 200,
  },
  {
    fieldName: 'industry',
    label: '客户所属行业',
    width: 140,
    minWidth: 120,
    searchable: {
      type: 'selectApi',
      searchParam: 'keywords',
      api: getIndustryTypePageList,
      optionValue: 'id',
      optionLabel: 'title',
      fieldName: 'industryId',
      placeholder: '请选择所属行业',
      label: '客户所属行业',
      order: 8,
    },
  },
  {
    fieldName: 'belongName',
    label: '所属员工',
    width: 120,
    minWidth: 100,
  },
  {
    fieldName: 'belongDepartment',
    label: '所属部门',
    width: 120,
    minWidth: 100,
  },
  {
    fieldName: 'createTimeStr',
    label: '创建时间',
    width: 170,
    minWidth: 160,
  },
];

export const getHeaderButs = (onAdd) => [
  { label: '新增', type: 'primary', icon: 'plus', size: 'default', onClick: onAdd },
];

export const getOperationColumn = (onEdit, onView, onDelete, onToOpenSea) => {
  return {
    label: '操作',
    width: 240,
    fixed: 'right',
    show: true,
    actions: [
      {
        label: '编辑',
        type: 'success',
        size: 'small',
        onClick: (row) => {
          onEdit && onEdit(row);
        },
        icon: 'edit',
      },
      {
        label: '详情',
        type: 'primary',
        size: 'small',
        onClick: (row) => {
          onView && onView(row);
        },
        icon: 'eye-open',
      },
      {
        label: '删除',
        type: 'danger',
        size: 'small',
        onClick: (row) => {
          onDelete && onDelete(row);
        },
        icon: 'delete',
      },
      {
        label: '移入公海',
        type: 'warning',
        size: 'small',
        onClick: (row) => {
          onToOpenSea && onToOpenSea(row);
        },
        icon: 'enter',
      },
      
    ],
  };
};

export default {
  columns,
  getHeaderButs
};
