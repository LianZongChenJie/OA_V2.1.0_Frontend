<template>
  <el-dialog
    v-model="dialogVisible"
    :title="dialogTitle"
    width="50%"
    append-to-body
    class="onboarding-dialog"
    @close="handleClose"
  >
    <div>
      <FormData ref="formDataRef" :readonly="readonly" />

      <!-- 审批流程信息：仅待提交状态展示（详情中选流程提交审批）；新增/编辑模式不展示 -->
      <template v-if="!isAddMode && !isEditMode && currentData">
        <template v-if="canSubmitCheck">
          <div class="form-section-title">审批流程信息</div>
          <div class="approval-flow-wrapper">
            <ApprovalFlow
              ref="approvalFlowRef"
              flow-title="入职"
              auto-select-single
            />
          </div>
        </template>
        <!-- 审批记录：审核中/已完成阶段展示，用于查看谁审批、走到哪一步 -->
        <div v-if="approvalProgress" class="approval-progress">
          {{ approvalProgress }}
        </div>
        <RecordSteps
          v-if="approvalRecords.length > 0"
          :records="approvalRecords"
        />
      </template>

      <!-- 审批意见（审批模式，或详情模式下当前审批人） -->
      <template v-if="isApproveMode || canApprove">
        <div class="form-section-title">审批操作</div>
        <el-form-item label="审批意见" prop="approveRemark" label-width="120px">
          <el-input
            v-model="approveRemark"
            type="textarea"
            :rows="3"
            placeholder="请输入审批意见"
          />
        </el-form-item>
      </template>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <template v-if="isApproveMode || canApprove">
          <el-button type="success" @click="handleApprove(1)">
            通过
          </el-button>
          <el-button type="danger" @click="handleApprove(2)">
            驳回
          </el-button>
        </template>
        <!-- 详情模式且待提交：提交审批进入流程 -->
        <el-button v-if="canSubmitCheck" type="primary" @click="handleSubmitCheck">
          提交审批
        </el-button>
        <!-- 详情模式且审核中且本人：撤销（对齐请假详情底部按钮） -->
        <el-button v-if="canRevoke" type="warning" @click="handleRevoke">
          撤销
        </el-button>
        <el-button v-if="isAddMode || isEditMode" type="primary" @click="handleSubmit">
          确 定
        </el-button>
        <el-button @click="dialogVisible = false">
          {{ isAddMode || isEditMode ? "取 消" : "关 闭" }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="OnboardingDialog">
import { ref, computed, nextTick, getCurrentInstance } from "vue";
import { add, edit } from "@/api/personnel/onboarding";
import FormData from "./formData.vue";
import ApprovalFlow from "@/components/ApprovalFlow/index.vue";
import RecordSteps from "@/components/RecordSteps/index.vue";
import {
  getFlowNodes,
  submitToFlow,
  approval,
} from "@/api/common/approval";
import useUserStore from "@/store/modules/user";

const { proxy } = getCurrentInstance();
const userStore = useUserStore();
const dialogVisible = ref(false);
const formDataRef = ref(null);
const approvalFlowRef = ref(null);
const currentData = ref(null);
const approveRemark = ref("");
// 审批记录与当前节点：列表行不带 records，详情打开时由 getFlowNodes 补齐
const approvalRecords = ref([]);
const approvalProgress = ref("");

// 模式: add | edit | view | approve
const mode = ref("add");

const isAddMode = computed(() => mode.value === "add");
const isEditMode = computed(() => mode.value === "edit");
const isViewMode = computed(() => mode.value === "view");
const isApproveMode = computed(() => mode.value === "approve");
const readonly = computed(() => mode.value !== "add" && mode.value !== "edit");

// 详情模式下也可直接审批：审核中(1) 且当前登录人是审批人（checkUids 为逗号拼接的 ID 串）。
// 列表审批按钮已移除，通过/驳回统一收口到详情弹窗。
const canApprove = computed(
  () =>
    isViewMode.value &&
    Number(currentData.value?.checkStatus) === 1 &&
    (String(currentData.value?.checkUids || "").split(",") || []).includes(
      String(userStore.id)
    )
);

const dialogTitle = computed(() => {
  if (mode.value === "add") return "新增入职申请";
  if (mode.value === "edit") return "编辑入职申请";
  if (mode.value === "approve") return "审批入职申请";
  return "入职申请详情";
});

// 待提交审批状态：草稿(0)/驳回(3)/撤销(4) 尚未进入审批流程，可在详情中选择流程并提交
const canSubmitCheck = computed(
  () =>
    isViewMode.value &&
    [0, 3, 4].includes(Number(currentData.value?.checkStatus))
);

/** 从用户对象里取姓名 */
function pickUserName(user) {
  return (
    user?.nickName ||
    user?.nick_name ||
    user?.userName ||
    user?.user_name ||
    user?.name ||
    ""
  );
}

/**
 * 审批记录状态文案：后端 getFlowNodes 返回的 checkStatusStr 映射与写入端语义错位
 * （把"审核通过=2"翻成"驳回"），这里按原始 checkStatus 数字在前端自行映射。
 * oa_flow_record.check_status 存的是审批后单据流转状态：
 *   0 提交 / 1 通过(中间节点) / 2 通过(最终节点) / 3 驳回 / 4 撤销(撤回)
 */
function mapRecordStatusName(record) {
  const raw = record?.checkStatus ?? record?.check_status;
  const map = { 0: "提交", 1: "通过", 2: "通过", 3: "驳回", 4: "撤销" };
  if (raw !== undefined && raw !== null && raw !== "") {
    return map[Number(raw)] || "审批记录";
  }
  // 无原始数字时回退后端文案
  return (
    record?.checkStatusStr ||
    record?.check_status_str ||
    record?.statusStr ||
    "审批记录"
  );
}

/**
 * 加载审批记录与当前进度（走公共网关 /basicdata/check/getFlowNodes）。
 * 参数 flowId=checkFlowId、actionId=行 id；返回对象（非数组），字段经后端驼峰转换：
 *  - records[]: checkUid / checkStatus / checkStatusStr / checkTimeStr / content
 *  - nodes[].checkUserInfo[]: userId / nickName（审批人姓名来源）
 *  - checkStepSort: 当前审批步骤序号
 */
function loadApprovalInfo(data) {
  approvalRecords.value = [];
  approvalProgress.value = "";
  const status = Number(data?.checkStatus);
  if (status === 0 || !data?.id || !data?.checkFlowId) return;

  getFlowNodes({ flowId: data.checkFlowId, actionId: data.id })
    .then((res) => {
      const detail = res?.data || {};
      const nodes = detail.nodes || [];

      // 建立 用户ID→姓名 映射：审批人来自 nodes[].checkUserInfo，发起人用 detail
      const userMap = {};
      nodes.forEach((node) => {
        const users = node.checkUserInfo || node.check_user_info || [];
        users.forEach((user) => {
          const id = user.userId ?? user.user_id ?? user.id;
          const name = pickUserName(user);
          if (id !== undefined && id !== null && name) userMap[String(id)] = name;
        });
      });
      if (detail.adminId != null && (detail.nickName || detail.adminName)) {
        userMap[String(detail.adminId)] = detail.nickName || detail.adminName;
      }

      // 审批记录：RecordSteps 需要 typeName / checkTimeStr / checkUser / content
      const rawRecords = detail.records || data.records || [];
      approvalRecords.value = rawRecords.map((record) => ({
        typeName: mapRecordStatusName(record),
        checkUser:
          record.checkUserName ||
          record.check_user_name ||
          userMap[String(record.checkUid ?? record.check_uid)] ||
          "-",
        checkTimeStr:
          record.checkTimeStr ||
          record.check_time_str ||
          record.checkTime ||
          record.check_time ||
          "",
        content: record.content || "",
      }));

      // 审核中展示当前节点：第 N 步 + 当前审批人
      if (status === 1) {
        const currentSort = Number(
          detail.checkStepSort ?? detail.check_step_sort ?? data.checkStepSort ?? 0
        );
        const currentNode = nodes.find(
          (node) => Number(node.sort) === currentSort
        );
        if (currentNode) {
          const names = (currentNode.checkUserInfo || currentNode.check_user_info || [])
            .map(pickUserName)
            .filter(Boolean);
          approvalProgress.value = `当前进度：第 ${currentSort + 1} 步${
            names.length ? ` · ${names.join("、")}` : ""
          }`;
        }
      }
    })
    .catch((error) => {
      console.error("获取审批记录失败:", error);
    });
}

/** 关闭弹窗 */
function handleClose() {
  formDataRef.value?.resetForm();
  currentData.value = null;
  approveRemark.value = "";
  approvalRecords.value = [];
  approvalProgress.value = "";
  mode.value = "add";
}

/** 打开弹窗 - 新增模式 */
function open() {
  mode.value = "add";
  currentData.value = null;
  approvalRecords.value = [];
  approvalProgress.value = "";
  dialogVisible.value = true;
  nextTick(() => {
    formDataRef.value?.resetForm();
  });
}

/** 打开弹窗 - 编辑模式（仅未提交审批的草稿态可编辑） */
function openEdit(data) {
  mode.value = "edit";
  currentData.value = data;
  dialogVisible.value = true;
  nextTick(() => {
    formDataRef.value?.resetForm();
    formDataRef.value?.setFormData(data);
  });
}

/** 打开弹窗 - 详情模式 */
function openView(data) {
  mode.value = "view";
  currentData.value = data;
  dialogVisible.value = true;
  loadApprovalInfo(data);
  nextTick(() => {
    formDataRef.value?.resetForm();
    formDataRef.value?.setFormData(data);
  });
}

/** 打开弹窗 - 审批模式 */
function openApprove(data) {
  mode.value = "approve";
  currentData.value = data;
  dialogVisible.value = true;
  loadApprovalInfo(data);
  nextTick(() => {
    formDataRef.value?.resetForm();
    formDataRef.value?.setFormData(data);
  });
}

/** 按接口契约组装入参：全部字段以字符串提交 */
function buildSubmitData(f) {
  // 接口所有字段类型均为 string；null/undefined 统一转为空串
  const s = (v) => (v === undefined || v === null ? "" : String(v));
  return {
    sex: s(f.sex),
    mobile: s(f.mobile),
    email: s(f.email),
    // 年龄：后端已新增 age 字段，直接提交
    age: s(f.age),
    birthday: s(f.birthday),
    idcard: s(f.idcard),
    nation: s(f.nation),
    // 弹窗展示"所在城市"，后端无 city 字段，城市名称写入 nativePlace 提交
    nativePlace: s(f.city) || s(f.nativePlace),
    political: s(f.political),
    maritalStatus: s(f.maritalStatus),
    workDate: s(f.workDate),
    residentType: s(f.residentType),
    residentPlace: s(f.residentPlace),
    homeAddress: s(f.homeAddress),
    currentAddress: s(f.currentAddress),
    contact: s(f.contact),
    contactMobile: s(f.contactMobile),
    personalDesc: s(f.personalDesc),
    // 接口要求头像字段，但表单按需求不展示头像，这里以空串占位
    thumb: "",
    graduateSchool: s(f.graduateSchool),
    graduateDay: s(f.graduateDay),
    speciality: s(f.speciality),
    specialityCate: s(f.specialityCate),
    education: s(f.education),
    pid: s(f.pid),
    positionId: s(f.positionId),
    entryTime: s(f.entryTime),
    positionRank: s(f.positionRank),
    staffing: s(f.staffing),
    name: s(f.name),
    entryDid: s(f.entryDid),
  };
}

/** 新增/编辑：只保存申请，不进入审批流程（审批流程在详情中继续） */
function handleSubmit() {
  formDataRef.value?.formRef.validate((valid) => {
    if (!valid) return;

    const raw = formDataRef.value?.getFormData();
    const submitData = buildSubmitData(raw);
    const editing = isEditMode.value;
    // 编辑需带主键 id
    if (editing) submitData.id = raw.id === undefined || raw.id === null ? "" : String(raw.id);
    proxy.$modal
      .confirm(editing ? "确认修改该入职申请吗？" : "确认新增该入职申请吗？")
      .then(() => (editing ? edit(submitData) : add(submitData)))
      .then(() => {
        proxy.$modal.msgSuccess(editing ? "修改成功" : "新增成功");
        dialogVisible.value = false;
        emit("success");
      })
      .catch(() => {});
  });
}

/** 详情中提交审批：走公共 submitToFlow（POST /basicdata/check/submitCheck），对齐请假 */
function handleSubmitCheck() {
  const flow = approvalFlowRef.value?.getSelectedFlow?.();
  const flowId = flow?.id ?? approvalFlowRef.value?.getFlowId?.();
  if (!flowId) {
    proxy.$modal.msgWarning("未获取到入职审批流程，请联系管理员");
    return;
  }
  const checkCopyUids = (approvalFlowRef.value?.getCopyUids?.() || []).join(",");

  proxy.$modal
    .confirm("提交后将进入审批流程，确认提交审批吗？")
    .then(() =>
      submitToFlow({
        content: "提交审批",
        actionId: currentData.value.id,
        flowId: flowId,
        checkName: flow?.checkTable || "entry_apply",
        checkFiles: "",
        checkCopyUids: checkCopyUids,
      })
    )
    .then(() => {
      proxy.$modal.msgSuccess("提交审批成功");
      dialogVisible.value = false;
      emit("success");
    })
    .catch(() => {});
}

/** 审批操作：走公共 approval（PUT /basicdata/check），对齐请假 ApprovalButtons
 *  checkStatus: 1通过 / 2驳回；通过时审批意见非必填，驳回时必填 */
function handleApprove(check) {
  const remark = approveRemark.value.trim();
  if (Number(check) === 2 && !remark) {
    proxy.$modal.msgWarning("请输入审批意见");
    return;
  }
  approval({
    actionId: currentData.value.id,
    flowId: currentData.value.checkFlowId,
    checkNode: currentData.value.checkStepSort,
    checkStatus: Number(check),
    content: remark,
  }).then(() => {
    proxy.$modal.msgSuccess(Number(check) === 1 ? "审批通过" : "已驳回");
    dialogVisible.value = false;
    emit("success");
  });
}

const emit = defineEmits(["success"]);

// 详情模式且审核中(1)且本人申请：显示撤销按钮（对齐请假 ApprovalButtons.canRevoke）
const canRevoke = computed(
  () =>
    isViewMode.value &&
    Number(currentData.value?.checkStatus) === 1 &&
    Number(currentData.value?.adminId) === Number(userStore.id)
);

/** 详情中撤销：走公共 approval（PUT /basicdata/check），checkStatus=3 */
function handleRevoke() {
  proxy.$modal
    .prompt("请输入撤销原因", "撤销审批", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      inputPattern: /\S+/,
      inputErrorMessage: "撤销原因不能为空",
    })
    .then(({ value }) =>
      approval({
        actionId: currentData.value.id,
        flowId: currentData.value.checkFlowId,
        checkNode: currentData.value.checkStepSort,
        checkStatus: 3,
        content: value,
      })
    )
    .then(() => {
      proxy.$modal.msgSuccess("撤销成功");
      dialogVisible.value = false;
      emit("success");
    })
    .catch(() => {});
}

defineExpose({
  open,
  openEdit,
  openView,
  openApprove,
});
</script>

<style scoped>
.form-section-title {
  font-size: 14px;
  font-weight: bold;
  color: #303133;
  margin: 20px 0 15px 0;
  padding-left: 10px;
  border-left: 3px solid #409eff;
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
}
.approval-flow-wrapper {
  overflow-x: hidden;
}
.approval-progress {
  margin: 16px 0 0;
  padding: 10px 15px;
  background: #f4f4f5;
  border-radius: 4px;
  color: #606266;
  font-size: 13px;
}
</style>

<style>
/* dialog 使用 append-to-body 后会挂载到 body 下，scoped 样式无法穿透 */
.onboarding-dialog .el-dialog {
  max-height: 88vh;
  display: flex;
  flex-direction: column;
}
.onboarding-dialog .el-dialog__body {
  max-height: calc(88vh - 120px);
  overflow-y: auto;
  overflow-x: hidden;
}
</style>
