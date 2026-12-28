export const columns = [
  {
    fieldName: 'id',
    label: '序号',
    type: 'index',
    width: 80,
    minWidth: 80,
    align: 'center',
  },
  
  {
    fieldName: 'amount',
    label: '付款金额(元)',
    width: "10%",
    minWidth: 110,
    align: 'right',
  },
  {
    fieldName: 'openTime',
    label: '付款时间',
    width: "10%",
    minWidth: 120,
  },
  {
    fieldName: 'supplierName',
    label: '收款方',
    minWidth: 200,
    width: "20%",
  },
  {
    fieldName: 'invoiceBank',
    label: '开户行',
    minWidth: 160,
  },
  {
    fieldName: 'invoiceAccount',
    label: '银行账号',
    minWidth: 180,
  },

  {
    fieldName: 'checkStatus',
    label: '审批状态',
    width: "10%",
    minWidth: 100,
    align: 'center',
    isDict: true,
    dict: 'check_status',
    searchable: {
      type: 'select',
      dictKey: 'check_status',
      fieldName: 'checkStatus',
      placeholder: '请选择审批状态',
      label: '审批状态',
      order: 2,
    },
  },
  {
    fieldName: 'checkName',
    label: '当前审核人',
    width: "10%",
    minWidth: 100,
  },
  {
    fieldName: 'adminName',
    label: '申请员工',
    width: "10%",
    minWidth: 100,
    show: false,
  },
  {
    fieldName: 'deptName',
    label: '申请部门', 
    width: "20%",
    minWidth: 100, 
    show: false,
  },
];


export const getHeaderButs = (onAdd) => [
  { label: '新增', type: 'primary', icon: 'plus', size: 'default', onClick: onAdd },
];

export const getOperationColumn = (onEdit, onView, onDelete, currentUserId, onPay) => {
  return {
    label: '操作',
    width: 170,
    fixed: 'right',
    show: true,
    actions: [
      {
        label: '编辑',
        type: 'success',
        size: 'small',
        isShow: (row) => [0, 3, 4].includes(Number(row.checkStatus)) && Number(row.adminId) === Number(currentUserId),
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
        isShow: (row) => [0, 3, 4].includes(Number(row.checkStatus)),
        onClick: (row) => {
          onDelete && onDelete(row);
        },
        icon: 'delete',
      },
      {
        label: '打款',
        type: 'primary',
        size: 'small',
        // 与详情弹窗「打款」按钮一致：审批通过且未付款
        isShow: (row) => Number(row.checkStatus) === 2 && Number(row.payStatus) === 0,
        onClick: (row) => {
          onPay && onPay(row);
        },
        icon: 'money',
      }
    ],
  };
};

export default {
  columns,
  getHeaderButs
};
