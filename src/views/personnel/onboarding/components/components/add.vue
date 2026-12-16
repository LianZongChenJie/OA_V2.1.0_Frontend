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

      <!-- 审批流程信息：仅详情/审批弹窗展示，新增弹窗不做审批流程 -->
      <template v-if="!isAddMode && currentData">
        <div class="form-section-title">审批流程信息</div>
        <div class="approval-flow-wrapper">
          <!-- 待提交状态：可选择流程并提交审批 -->
          <ApprovalFlow
            v-if="canSubmitCheck"
            ref="approvalFlowRef"
            flow-title="入职"
            auto-select-single
          />
          <!-- 已进入/完成审批：只读 ApprovalFlow（财务/合同详情风格）。
               必须传 model-value：组件内部 flowId 只从 modelValue 初始化、不响应 props.flowId，
               不传则流程名称/抄送人/审批流程详情全空。不传 actionId，避免组件内
               fetchFlowNodes 的无效请求（其 res.data?.length 判据对返回对象无效）。 -->
          <ApprovalFlow
            v-else
            :model-value="flowModelValue"
            :disabled="true"
            flow-title="入职"
          />
        </div>
        <RecordSteps
          v-if="
            currentData &&
            Number(currentData.checkStatus) !== 0 &&
            currentData.records &&
            currentData.records.length > 0
          "
          :records="currentData.records"
        />
      </template>

      <!-- 审批意见（审批模式） -->
      <template v-if="isApproveMode">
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
        <template v-if="isApproveMode">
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
        <el-button v-if="isAddMode" type="primary" @click="handleSubmit">
          确 定
        </el-button>
        <el-button @click="dialogVisible = false">
          {{ isAddMode ? "取 消" : "关 闭" }}
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="OnboardingDialog">
import { ref, computed, nextTick, getCurrentInstance } from "vue";
import { add, submitCheck, flowCheck } from "@/api/personnel/onboarding";
import FormData from "./formData.vue";
import ApprovalFlow from "@/components/ApprovalFlow/index.vue";
import RecordSteps from "@/components/RecordSteps/index.vue";
import useUserStore from "@/store/modules/user";

const { proxy } = getCurrentInstance();
const userStore = useUserStore();
const dialogVisible = ref(false);
const formDataRef = ref(null);
const approvalFlowRef = ref(null);
const currentData = ref(null);
const approveRemark = ref("");

// 模式: add | view | approve
const mode = ref("add");

const isAddMode = computed(() => mode.value === "add");
const isViewMode = computed(() => mode.value === "view");
const isApproveMode = computed(() => mode.value === "approve");
const readonly = computed(() => mode.value !== "add");

const dialogTitle = computed(() => {
  if (mode.value === "add") return "新增入职申请";
  if (mode.value === "approve") return "审批入职申请";
  return "入职申请详情";
});

// 待提交审批状态：草稿(0)/驳回(3)/撤销(4) 尚未进入审批流程，可在详情中选择流程并提交
const canSubmitCheck = computed(
  () =>
    isViewMode.value &&
    [0, 3, 4].includes(Number(currentData.value?.checkStatus))
);

/**
 * 只读 ApprovalFlow 的回显数据（财务/合同详情风格）。
 * 组件内部 flowId 只从 modelValue 初始化（不响应 props.flowId），必须显式传，
 * 否则流程名称下拉、抄送人、审批流程详情整块都不显示。
 * 流程选项的 id 为 number，对 checkFlowId 做数值归一，保证严格比较能匹配。
 */
const flowModelValue = computed(() => {
  const row = currentData.value || {};
  const rawFlowId = row.checkFlowId;
  const flowId =
    rawFlowId === undefined || rawFlowId === null || rawFlowId === ""
      ? ""
      : Number.isNaN(Number(rawFlowId))
        ? rawFlowId
        : Number(rawFlowId);
  return {
    checkFlowId: flowId,
    checkCopyUids: row.checkCopyUids || [],
  };
});

/** 关闭弹窗 */
function handleClose() {
  formDataRef.value?.resetForm();
  currentData.value = null;
  approveRemark.value = "";
  mode.value = "add";
}

/** 打开弹窗 - 新增模式 */
function open() {
  mode.value = "add";
  currentData.value = null;
  dialogVisible.value = true;
  nextTick(() => {
    formDataRef.value?.resetForm();
  });
}

/** 打开弹窗 - 详情模式 */
function openView(data) {
  mode.value = "view";
  currentData.value = data;
  dialogVisible.value = true;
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

/** 新增：只调用 add 保存申请，不进入审批流程（审批流程在详情中继续） */
function handleSubmit() {
  formDataRef.value?.formRef.validate((valid) => {
    if (!valid) return;

    const submitData = buildSubmitData(formDataRef.value?.getFormData());
    proxy.$modal
      .confirm("确认新增该入职申请吗？")
      .then(() => add(submitData))
      .then(() => {
        proxy.$modal.msgSuccess("新增成功");
        dialogVisible.value = false;
        emit("success");
      })
      .catch(() => {});
  });
}

/** 详情中提交审批：选择流程后走 /api/flow/submitCheck 进入审批流程 */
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
      submitCheck({
        actionId: currentData.value.id,
        flowId: flowId,
        checkName: "entry_apply",
        checkUids: "",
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

/** 审批操作：通过 check=1 / 驳回 check=2，走 /api/flow/flowCheck
 *  通过时审批意见非必填，驳回时必填 */
function handleApprove(check) {
  const remark = approveRemark.value.trim();
  if (Number(check) === 2 && !remark) {
    proxy.$modal.msgWarning("请输入审批意见");
    return;
  }
  // 按接口示例组装：通过带完整字段，驳回仅带 4 个核心字段
  const data = {
    actionId: currentData.value.id,
    checkName: "entry_apply",
    check: Number(check),
    content: remark,
  };
  if (Number(check) === 1) {
    data.checkFiles = "";
    data.checkUids = "";
    data.checkNode = currentData.value.checkStepSort;
  }
  flowCheck(data).then(() => {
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

/** 详情中撤销：prompt 输入原因后走 flowCheck check=3 */
function handleRevoke() {
  proxy.$modal
    .prompt("请输入撤销原因", "撤销审批", {
      confirmButtonText: "确定",
      cancelButtonText: "取消",
      inputPattern: /\S+/,
      inputErrorMessage: "撤销原因不能为空",
    })
    .then(({ value }) =>
      flowCheck({
        actionId: currentData.value.id,
        checkName: "entry_apply",
        check: 3,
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
