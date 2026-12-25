<template>
  <el-form
    ref="formRef"
    :model="form"
    :rules="readonly ? {} : rules"
    label-width="120px"
  >
    <!-- 合同基本信息 -->
    <div class="form-section-title">合同基本信息</div>

    <!-- 第一行：合同性质 + 合同名称 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="合同性质" prop="types">
          <el-select
            v-model="form.types"
            :disabled="readonly"
            placeholder="请选择合同性质"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="dict in seal_contract_types"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="合同名称" prop="name">
          <el-input
            v-model="form.name"
            placeholder="请输入合同名称"
            :disabled="readonly"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 第二行：签约主体 + 合同类别 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="签约主体" prop="subjectId">
          <el-select
            v-model="form.subjectId"
            :disabled="readonly"
            placeholder="请选择签约主体"
            clearable
            filterable
            style="width: 100%"
          >
            <el-option
              v-for="item in enterpriseOptions"
              :key="item.id"
              :label="item.title"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="合同类别" prop="cateId">
          <el-select
            v-model="form.cateId"
            :disabled="readonly"
            placeholder="请选择合同类别"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="item in classifyOptions"
              :key="item.id"
              :label="item.title"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 第三行：合同时间 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-form-item label="合同时间" prop="contractTime">
          <el-date-picker
            v-model="form.contractTime"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            :disabled="readonly"
            style="width: 100%"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 第四行：客户名称 + 客户代表 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="客户名称" prop="customerId">
          <el-select
            v-model="form.customerId"
            :disabled="readonly"
            placeholder="请选择客户名称"
            clearable
            filterable
            style="width: 100%"
            @change="handleCustomerChange"
          >
            <el-option
              v-for="item in customerOptions"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="客户代表" prop="contactName">
          <el-input
            v-model="form.contactName"
            placeholder="请输入客户代表"
            :disabled="readonly"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 第五行：客户地址 + 客户联系方式 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="客户地址" prop="contactAddress">
          <el-input
            v-model="form.contactAddress"
            placeholder="请输入客户地址"
            :disabled="readonly"
          />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="客户联系方式" prop="contactMobile">
          <el-input
            v-model="form.contactMobile"
            placeholder="请输入客户联系方式"
            :disabled="readonly"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 第六行：合同金额 + 合同编号 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="合同金额" prop="cost">
          <el-input-number
            v-model="form.cost"
            :min="0"
            :precision="2"
            placeholder="请输入合同金额"
            :disabled="readonly"
            style="width: 100%"
          />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="合同编号" prop="code">
          <el-input
            v-model="form.code"
            placeholder="请输入合同编号"
            :disabled="readonly"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 合同签订信息 -->
    <div class="form-section-title">合同签订信息</div>

    <!-- 第七行：签订人 + 所属部门 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="签订人" prop="signUid">
          <el-select
            v-model="form.signUid"
            :disabled="readonly"
            placeholder="请选择签订人"
            clearable
            filterable
            style="width: 100%"

          >
            <el-option
              v-for="item in userOptions"
              :key="item.userId"
              :label="item.nickName"
              :value="item.userId"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="所属部门" prop="did">
          <DeptCascader
            v-model="form.did"
            :emit-path="false"
            :readonly="readonly"
            placeholder="请选择所属部门"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 第八行：签订日期 + 制定人 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="签订日期" prop="signTime">
          <el-date-picker
            v-model="form.signTime"
            type="date"
            placeholder="请选择签订日期"
            :disabled="readonly"
            style="width: 100%"
            value-format="YYYY-MM-DD"
          />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="制定人" prop="preparedUid">
          <el-select
            v-model="form.preparedUid"
            :disabled="readonly"
            placeholder="请选择制定人"
            clearable
            filterable
            style="width: 100%"

          >
            <el-option
              v-for="item in userOptions"
              :key="item.userId"
              :label="item.nickName"
              :value="item.userId"
            />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 第九行：保管人 + 共享人 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="保管人" prop="keeperUid">
          <el-select
            v-model="form.keeperUid"
            :disabled="readonly"
            placeholder="请选择保管人"
            clearable
            filterable
            style="width: 100%"

          >
            <el-option
              v-for="item in userOptions"
              :key="item.userId"
              :label="item.nickName"
              :value="item.userId"
            />
          </el-select>
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="共享人" prop="shareIds">
          <el-select
            v-model="form.shareIds"
            :disabled="readonly"
            placeholder="请选择共享人"
            multiple
            filterable
            clearable
            collapse-tags
            collapse-tags-tooltip
            style="width: 100%"
          >
            <el-option
              v-for="item in userOptions"
              :key="item.userId"
              :label="item.nickName"
              :value="item.userId"
            />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 其他信息 -->
    <div class="form-section-title">其他信息</div>

    <!-- 第十行：备注信息 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-form-item label="备注信息" prop="remark">
          <el-input
            v-model="form.remark"
            type="textarea"
            :rows="4"
            placeholder="请输入备注信息"
            :disabled="readonly"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 附件上传 -->
    <el-row :gutter="20">
      <el-col :span="24">
        <el-form-item label="附件列表">
          <UploadAttachmentList
            v-model="form.attachments"
            :disabled="readonly"
            :limit="10"
            action="tender/attachment/upload"
            @downloadApi="downFiles"
          />
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>

<script setup name="SalesContractFormData">
import { ref, reactive, getCurrentInstance, onMounted } from "vue";
import { getPageList as getCustomerPageList, getDetail as getCustomerDetail } from "@/api/customer/list/index.js";
import { listUser } from "@/api/system/user.js";
import { getPageList as getEnterprisePageList } from "@/api/base/common/businessEntity/index.js";
import { getPageList as getClassifyPageList } from "@/api/base/contract/classify/index.js";
import DeptCascader from "@/components/DeptCascader/index.vue";
import UploadAttachmentList from "@/components/UploadAttachmentList/index.vue";
import { downloadFile } from "@/utils/download";
import { fetchGeneratedCode } from "@/utils/docNumber";

const { proxy } = getCurrentInstance();
const { seal_contract_types } = proxy.useDict("seal_contract_types");

const props = defineProps({
  // 是否只读
  readonly: {
    type: Boolean,
    default: false,
  },
  // 表单数据
  modelValue: {
    type: Object,
    default: () => ({}),
  },
});

const emit = defineEmits(["update:modelValue"]);

const formRef = ref(null);

// 下拉选项数据
const userOptions = ref([]);
const enterpriseOptions = ref([]);
const customerOptions = ref([]);
const classifyOptions = ref([]);

// 表单数据
const form = reactive({
  // 合同基本信息
  id: undefined,
  types: "",
  name: "",
  subjectId: "",
  cateId: "",
  contractTime: [],
  customerId: "",
  customer: "",
  contactName: "",
  contactAddress: "",
  contactMobile: "",
  cost: undefined,
  code: "",
  // 合同签订信息
  signUid: "",
  did: "",
  signTime: "",
  preparedUid: "",
  keeperUid: "",
  shareIds: [],
  // 其他信息
  remark: "",
  // 附件列表
  attachments: [],
  // 审批状态
  checkStatus: undefined,
});

// 验证规则
const rules = {
  types: [{ required: true, message: "请选择合同性质", trigger: "change" }],
  name: [{ required: true, message: "请输入合同名称", trigger: "blur" }],
  subjectId: [{ required: true, message: "请选择签约主体", trigger: "change" }],
  cateId: [{ required: true, message: "请选择合同类别", trigger: "change" }],
  contractTime: [
    { required: true, message: "请选择合同时间", trigger: "change" },
  ],
  customerId: [
    { required: true, message: "请选择客户名称", trigger: "change" },
  ],
  contactName: [{ required: true, message: "请输入客户代表", trigger: "blur" }],
  contactMobile: [
    { required: true, message: "请输入客户联系方式", trigger: "blur" },
  ],
  cost: [{ required: true, message: "请输入合同金额", trigger: "blur" }],
  code: [{ required: true, message: "请输入合同编号", trigger: "blur" }],
  signUid: [{ required: true, message: "请选择签订人", trigger: "change" }],
  did: [{ required: true, message: "请选择所属部门", trigger: "change" }],
  signTime: [{ required: true, message: "请选择签订日期", trigger: "change" }],
  preparedUid: [{ required: true, message: "请选择制定人", trigger: "change" }],
  keeperUid: [{ required: true, message: "请选择保管人", trigger: "change" }],
};

/** 获取用户列表 */
function getUserList() {
  listUser({ pageNum: 1, pageSize: 1000 }).then((response) => {
    userOptions.value = response.rows || [];
  });
}

/** 获取企业主体列表 */
function getEnterpriseList() {
  getEnterprisePageList({ pageNum: 1, pageSize: 20 }).then((response) => {
    enterpriseOptions.value = response.rows || [];
  });
}

/** 获取客户列表 */
function getCustomerList(query = {}) {
  getCustomerPageList({ pageNum: 1, pageSize: 100, ...query }).then(
    (response) => {
      customerOptions.value = response.rows || [];
    },
  );
}

/** 获取合同分类列表 */
function getClassifyList() {
  getClassifyPageList({ pageNum: 1, pageSize: 100 }).then((response) => {
    classifyOptions.value = response.rows || [];
  });
}

/** 客户选择变更：回填客户名称、代表、地址、联系方式 */
function handleCustomerChange(customerId) {
  if (!customerId) {
    form.customer = "";
    form.contactName = "";
    form.contactAddress = "";
    form.contactMobile = "";
    return;
  }
  const selectedCustomer = customerOptions.value.find(
    (item) => item.id === customerId,
  );
  const fillFromCustomer = (data = {}) => {
    if (String(form.customerId) !== String(customerId)) return;
    const contact = data.contactInfo || {};
    form.customer = data.name || selectedCustomer?.name || "";
    form.contactName =
      data.contactName || contact.name || selectedCustomer?.contactName || "";
    form.contactAddress =
      data.address || contact.address || selectedCustomer?.address || "";
    form.contactMobile =
      data.contactMobile ||
      data.mobile ||
      contact.mobile ||
      selectedCustomer?.contactMobile ||
      selectedCustomer?.mobile ||
      "";
  };
  // 先用列表已有数据回填，再拉详情补全（列表可能不含联系人等信息）
  fillFromCustomer(selectedCustomer);
  getCustomerDetail(customerId).then((res) => {
    fillFromCustomer(res.data || res || {});
  }).catch(() => {});
}

/** 文件下载 */
const downFiles = (file) => {
  if (!file.id) {
    proxy.$modal.msgWarning("文件ID不存在");
    return;
  }
  const baseUrl = import.meta.env.VITE_APP_BASE_API || "";
  const url = baseUrl + `/system/contract/attachment/download/${file.id}`;
  downloadFile(url, file.fileName || file.name || "下载文件").catch(() => {
    proxy.$modal.msgError("下载失败");
  });
};

/** 重置表单 */
function resetForm() {
  form.id = undefined;
  // 合同基本信息
  form.types = "";
  form.name = "";
  form.subjectId = "";
  form.cateId = "";
  form.contractTime = [];
  form.customerId = "";
  form.customer = "";
  form.contactName = "";
  form.contactAddress = "";
  form.contactMobile = "";
  form.cost = undefined;
  form.code = "";
  // 合同签订信息
  form.signUid = "";
  form.did = "";
  form.signTime = "";
  form.preparedUid = "";
  form.keeperUid = "";
  form.shareIds = [];
  // 其他信息
  form.remark = "";
  // 附件列表
  form.attachments = [];
  // 审批状态
  form.checkStatus = undefined;
  formRef.value?.clearValidate();
}

/** 时间字段转 YYYY-MM-DD：优先用后端格式化字符串，兜底把秒级时间戳转换 */
function toDateStr(value) {
  if (value === undefined || value === null || value === "") return "";
  if (typeof value === "string") return value.slice(0, 10);
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return "";
  const d = new Date(num * 1000);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

/** 填充表单数据 */
function setFormData(data) {
  form.id = data.id;
  // 合同基本信息
  form.types =
    data.types !== undefined && data.types !== null ? String(data.types) : "";
  form.name = data.name || "";
  form.subjectId =
    data.subjectId !== undefined &&
    data.subjectId !== null &&
    data.subjectId !== ""
      ? Number(data.subjectId)
      : "";
  form.cateId =
    data.cateId !== undefined && data.cateId !== null && data.cateId !== ""
      ? Number(data.cateId)
      : data.cataId !== undefined && data.cataId !== null && data.cataId !== ""
        ? Number(data.cataId)
        : "";
  // 将开始时间和结束时间组合为数组（优先使用后端格式化字段，兼容旧数据的时间戳）
  const startTimeStr = toDateStr(data.startTimeStr ?? data.startTime);
  const endTimeStr = toDateStr(data.endTimeStr ?? data.endTime);
  form.contractTime = startTimeStr || endTimeStr ? [startTimeStr, endTimeStr] : [];
  form.customerId = data.customerId || "";
  form.customer = data.customer || "";
  form.contactName = data.contactName || "";
  form.contactAddress = data.contactAddress || "";
  form.contactMobile = data.contactMobile || "";
  form.cost =
    data.cost !== undefined && data.cost !== null && data.cost !== ""
      ? Number(data.cost)
      : undefined;
  form.code = data.code || "";
  // 合同签订信息
  form.signUid = data.signUid || "";
  form.did = data.did || "";
  form.signTime = toDateStr(data.signTimeStr ?? data.signTime);
  form.preparedUid = data.preparedUid || "";
  form.keeperUid = data.keeperUid || "";
  form.shareIds = data.shareIds
    ? Array.isArray(data.shareIds)
      ? data.shareIds.map((id) => Number(id))
      : String(data.shareIds)
          .split(",")
          .filter((id) => id.trim())
          .map((id) => Number(id))
    : [];
  // 其他信息
  form.remark = data.remark || "";
  // 附件列表
  form.attachments = data.attachments || [];
  // 审批状态
  form.checkStatus = data.checkStatus;
}

/** 获取表单数据 */
function getFormData() {
  return { ...form };
}

/** 初始化数据 */
onMounted(() => {
  getUserList();
  getEnterpriseList();
  getCustomerList();
  getClassifyList();
});

// 暴露方法给父组件
// 文号生成参数：按文号规则名称 title 匹配
const DOC_NUMBER_PARAMS = {
  title: "销售合同",
};

/** 新增时按文号规则默认生成合同编号 */
async function generateCode() {
  const code = await fetchGeneratedCode(DOC_NUMBER_PARAMS);
  if (code) form.code = code;
}

defineExpose({
  formRef,
  resetForm,
  setFormData,
  getFormData,
  generateCode,
  docNumberTitle: DOC_NUMBER_PARAMS.title,
  form,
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
</style>
