import { listDept } from "@/api/system/dept";
import auth from "@/plugins/auth";

/**
 * 部门下拉数据源（供搜索栏 selectApi 使用）。
 * SearchBar 的 selectApi 只从返回值的 res.rows 取选项，
 * 而部门接口 /system/dept/list 返回的是 res.data（平铺数组），
 * 直接传 listDept 会导致下拉选项为空、看起来像输入框，这里做结构适配。
 */
const listDeptForSearch = (params) =>
  listDept(params).then((res) => {
    const rows = res?.data || [];
    return { code: res?.code, rows, total: rows.length };
  });

/**
 * 入职申请列表列配置
 * 字段与接口 GET /personnel/entry/list 的 rows 返回值保持一致
 */
export const columns = [
  {
    fieldName: "id",
    label: "ID号",
    width: 80,
    minWidth: 80,
    align: "center",
  },
  {
    fieldName: "checkStatus",
    label: "审核状态",
    width: "8%",
    minWidth: 100,
    align: "center",
    isDict: true,
    dict: "check_status",
    searchable: {
      type: "select",
      dictKey: "check_status",
      fieldName: "checkStatus",
      placeholder: "请选择审批状态",
      label: "审批状态",
      order: 1,
    },
  },
  {
    fieldName: "name",
    label: "姓名",
    width: "10%",
    minWidth: 100,
  },
  {
    // 接口 sex 为 1男 / 2女，并同时返回 sexName，直接展示中文名称
    fieldName: "sexName",
    label: "性别",
    width: 60,
    minWidth: 60,
    align: "center",
  },
  {
    // 接口手机号码字段为 mobile
    fieldName: "mobile",
    label: "手机号码",
    width: "10%",
    minWidth: 120,
  },
  {
    fieldName: "deptName",
    label: "入职部门",
    width: "10%",
    minWidth: 100,
    searchable: {
      type: "selectApi",
      api: listDeptForSearch,
      optionValue: "deptId",
      optionLabel: "deptName",
      // 输入关键字按部门名称交给接口过滤
      searchParam: "deptName",
      // 接口入职部门筛选参数为 entryDid
      fieldName: "entryDid",
      placeholder: "请选择入职部门",
      label: "入职部门",
      order: 2,
    },
  },
  {
    // 接口岗位/职称字段为 positionTitle
    fieldName: "positionTitle",
    label: "入职岗位",
    width: "10%",
    minWidth: 100,
  },
  {
    // 接口创建人姓名为 adminName（对应截图“申请人”）
    fieldName: "adminName",
    label: "申请人",
    width: "8%",
    minWidth: 90,
  },
  {
    fieldName: "createTime",
    label: "申请时间",
    width: "12%",
    minWidth: 160,
  },
  {
    // 接口当前审批人姓名字段为 checkName
    fieldName: "checkName",
    label: "当前审核人",
    width: "8%",
    minWidth: 100,
  },
  {
    // 入职状态：后端返回 confirmStatus，0未入职 / 1已入职
    fieldName: "confirmStatus",
    label: "入职状态",
    width: "8%",
    minWidth: 100,
    align: "center",
  },
  {
    // 接口入职时间字段为 entryTime；筛选使用 beginTime / endTime 日期范围
    fieldName: "entryTime",
    label: "入职日期",
    width: "10%",
    minWidth: 120,
    searchable: {
      type: "dateRange",
      fieldName: "entryTimeRange",
      searchKey: ["beginTime", "endTime"],
      placeholder: "入职日期",
      label: "入职日期",
      dateFormat: "YYYY-MM-DD",
      order: 3,
    },
  },
  {
    // 接口关键字参数为 keywords（姓名/手机号/身份证）
    fieldName: "keywords",
    label: "关键字",
    searchableOnly: true,
    searchable: {
      type: "input",
      fieldName: "keywords",
      placeholder: "请输入姓名/手机号/身份证",
      label: "关键字",
      order: 4,
    },
  },
];

export const getHeaderButs = (onAdd, onExport) => [
  {
    label: "新增入职申请",
    type: "primary",
    icon: "plus",
    size: "default",
    onClick: onAdd,
    isShow: () => auth.hasPermi("personnel:talent:add"),
  },
  {
    label: "导出",
    type: "warning",
    icon: "download",
    size: "default",
    onClick: onExport,
    // 暂不开放导出：先隐藏按钮，保留配置便于后续恢复
    isShow: () => auth.hasPermi("personnel:talent:export"),
    // isShow: () => false,
  },
];

/**
 * 操作列：按「每行的审核状态 + 当前行与登录人关系」判断按钮，参考简历库实现。
 * checkStatus: 0待提交审批(草稿) 1审核中 2审核通过 3审核不通过 4撤销审核
 * 注意：0 为新增后尚未提交审批的草稿态，没有审批人、无可撤销，只有详情(提交审批)/删除；
 *       提交审批后进入 1 审核中，才出现审批/撤销。
 * @param handlers { onView, onApprove, onEntry, onRevoke, onDelete }
 * @param getUserId 函数，返回当前登录用户 id（保持响应式）
 */
export const getOperationColumn = (handlers = {}, getUserId) => {
  const { onView, onApprove, onEntry, onRevoke, onDelete } = handlers;
  const status = (row) => Number(row?.checkStatus);
  // 入职状态：0 未入职 / 1 已入职（列表插槽同此取值）
  const isOnboarded = (row) => Number(row?.confirmStatus) === 1;
  const currentUserId = () =>
    typeof getUserId === "function" ? getUserId() : getUserId;
  // 是否为本申请人创建
  const isMine = (row) =>
    String(row?.adminId ?? "") !== "" &&
    String(row.adminId) === String(currentUserId());
  // 是否超管：项目约定 roles 含 "admin"，auth.hasRole("admin") 即判断该角色
  const isSuperAdmin = () => auth.hasRole("admin");
  // 是否为当前审批人（checkUids 为逗号拼接的 ID 串）
  const isCurrentApprover = (row) =>
    (String(row?.checkUids || "").split(",") || []).includes(
      String(currentUserId())
    );

  return {
    label: "操作",
    // 紧凑到刚好并排放下「详情」+「确认入职」两个带图标的小按钮；
    // 更多按钮时由 .operation-buttons 的 flex-wrap 自动换行
    width: 190,
    fixed: "right",
    show: true,
    actions: [
      {
        // 详情：所有行
        label: "详情",
        type: "primary",
        size: "small",
        icon: "eye-open",
        isShow: () => true,
        onClick: (row) => onView?.(row),
      },
      {
        // 审批：仅审核中(1)，且当前登录人是审批人；待提交(0)尚未进入流程，无可审批
        label: "审批",
        type: "warning",
        size: "small",
        icon: "edit",
        isShow: (row) => status(row) === 1 && isCurrentApprover(row),
        onClick: (row) => onApprove?.(row),
      },
      {
        // 撤销：仅审核中(1)且本人申请；待提交(0)还没进入审批流程，无可撤销
        label: "撤销",
        type: "danger",
        size: "small",
        icon: "stop",
        isShow: (row) => status(row) === 1 && isMine(row),
        onClick: (row) => onRevoke?.(row),
      },
      {
        // 确认入职：审核通过(2)且尚未入职(confirmStatus!==1)，且只能由发起人或超管操作；审批人不可见
        label: "确认入职",
        type: "success",
        size: "small",
        icon: "onboarding",
        isShow: (row) =>
          status(row) === 2 &&
          !isOnboarded(row) &&
          (isMine(row) || isSuperAdmin()),
        onClick: (row) => onEntry?.(row),
      },
      {
        // 删除：草稿/待审核(0)、审核不通过(3)、已撤销(4)，本人申请
        label: "删除",
        type: "danger",
        size: "small",
        icon: "delete",
        isShow: (row) => [0, 3, 4].includes(status(row)) && isMine(row),
        onClick: (row) => onDelete?.(row),
      },
    ],
  };
};
