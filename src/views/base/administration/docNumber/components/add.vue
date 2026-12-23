<template>
  <el-dialog
    :title="dialogTitle"
    v-model="dialogVisible"
    width="600px"
    append-to-body
    class="doc-number-dialog"
    @close="handleClose"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="120px"
    >
      <el-form-item label="文号规则名称" prop="title">
        <el-input
          v-model="form.title"
          placeholder="请输入文号规则名称"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item label="文号规则类型" prop="cate">
        <el-select
          v-model="form.cate"
          placeholder="请选择文号规则类型"
          clearable
          style="width: 100%"
        >
          <el-option
            v-for="item in CATE_OPTIONS"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="文号规则前缀" prop="prefix">
        <el-input
          v-model="form.prefix"
          placeholder="请输入文号规则前缀，例如：zzz"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item label="文号规则编码" prop="code">
        <el-input
          v-model="form.code"
          placeholder="请输入文号规则编码，例如：YYYY，YYYYMMDD"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item label="文号起始序号" prop="startNo">
        <el-input
          v-model="form.startNo"
          placeholder="请输入文号起始序号，例如：0"
          maxlength="50"
        />
      </el-form-item>
      <el-form-item label="文号规则格式" prop="ruleFormat">
        <div class="rule-format">
          <div class="rule-format__tokens">
            <el-button
              v-for="item in FORMAT_TOKENS"
              :key="item.value"
              :type="formatParts.includes(item.value) ? 'primary' : 'default'"
              class="rule-format__token"
              @click="toggleFormatToken(item.value)"
            >
              {{ item.label }}（{{ item.value }}）
            </el-button>
            <el-button
              type="danger"
              link
              class="rule-format__clear"
              @click="clearFormat"
            >
              清 除
            </el-button>
          </div>
          <div class="rule-format__result">
            <span v-if="form.ruleFormat">{{ form.ruleFormat }}</span>
            <span v-else class="rule-format__placeholder">
              请依次点击标识、前缀、序号生成文号规则格式
            </span>
          </div>
        </div>
      </el-form-item>
      <el-form-item label="数据表名" prop="businessTable">
        <el-input
          v-model="form.businessTable"
          placeholder="请输入数据表名"
          maxlength="100"
        />
      </el-form-item>
      <!-- 编辑接口不接收 status，仅新增时展示 -->
      <el-form-item v-if="!isEdit" label="状态" prop="status">
        <el-radio-group v-model="form.status">
          <el-radio
            v-for="item in STATUS_OPTIONS"
            :key="item.value"
            :label="item.value"
          >
            {{ item.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
    </el-form>

    <template #footer>
      <div class="dialog-footer">
        <el-button type="primary" @click="handleSubmit">确 定</el-button>
        <el-button @click="dialogVisible = false">取 消</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="AddDocNumber">
import { ref, reactive, computed, getCurrentInstance } from "vue";
import { add, edit } from "@/api/administration/docNumber";
import { CATE_OPTIONS, STATUS_OPTIONS } from "../config/columns";

const { proxy } = getCurrentInstance();

// 文号规则格式可选动态段，点击顺序即拼接顺序
const FORMAT_TOKENS = [
  { label: "标识", value: "code" },
  { label: "前缀", value: "prefix" },
  { label: "序号", value: "start_no" },
];

const dialogVisible = ref(false);
const formRef = ref(null);
const isEdit = ref(false);
// 已点击选中的动态段（按点击顺序）
const formatParts = ref([]);

const form = reactive({
  id: undefined,
  title: "",
  cate: undefined,
  prefix: "",
  code: "",
  startNo: "",
  ruleFormat: "",
  businessTable: "",
  status: "1",
});

const dialogTitle = computed(() => (isEdit.value ? "编辑文号配置" : "新增文号配置"));

const rules = {
  title: [{ required: true, message: "请输入文号规则名称", trigger: "blur" }],
  cate: [{ required: true, message: "请选择文号规则类型", trigger: "change" }],
  prefix: [{ required: true, message: "请输入文号规则前缀", trigger: "blur" }],
  code: [{ required: true, message: "请输入文号规则编码", trigger: "blur" }],
  startNo: [{ required: true, message: "请输入文号起始序号", trigger: "blur" }],
  ruleFormat: [
    {
      validator: (rule, value, callback) => {
        if (selectedTokenCount() !== FORMAT_TOKENS.length) {
          callback(new Error("请依次点击标识、前缀、序号，完善文号规则格式"));
          return;
        }
        callback();
      },
      trigger: "change",
    },
  ],
  status: [{ required: true, message: "请选择状态", trigger: "change" }],
};

const TOKEN_VALUES = FORMAT_TOKENS.map((item) => item.value);

/** 已选中的动态段数量 */
function selectedTokenCount() {
  return formatParts.value.filter((part) => TOKEN_VALUES.includes(part)).length;
}

/** 点击动态段：已选中则取消，未选中则追加到末尾 */
function toggleFormatToken(value) {
  const index = formatParts.value.indexOf(value);
  if (index > -1) {
    formatParts.value.splice(index, 1);
  } else {
    formatParts.value.push(value);
  }
  form.ruleFormat = formatParts.value.join("+");
  formRef.value?.clearValidate("ruleFormat");
}

/** 清除已拼接的文号规则格式 */
function clearFormat() {
  formatParts.value = [];
  form.ruleFormat = "";
}

/** 解析已有 ruleFormat，保留固定段并去重动态段 */
function parseRuleFormat(ruleFormat) {
  const parts = [];
  toStr(ruleFormat)
    .split("+")
    .map((part) => part.trim())
    // 历史数据存在 "''" 这类空值占位，按空格式处理
    .filter((part) => part && part !== "''" && part !== '""')
    .forEach((part) => {
      const isFixed = !TOKEN_VALUES.includes(part);
      if (isFixed || !parts.includes(part)) parts.push(part);
    });
  return parts;
}

const toStr = (val) => (val === undefined || val === null ? "" : String(val));

function reset() {
  form.id = undefined;
  form.title = "";
  form.cate = undefined;
  form.prefix = "";
  form.code = "";
  form.startNo = "";
  form.ruleFormat = "";
  formatParts.value = [];
  form.businessTable = "";
  form.status = "1";
  isEdit.value = false;
  formRef.value?.clearValidate();
}

function handleClose() {
  reset();
}

function open() {
  reset();
  dialogVisible.value = true;
}

function openEdit(data) {
  reset();
  form.id = data.id;
  form.title = toStr(data.title);
  form.cate = data.cate !== undefined && data.cate !== null ? toStr(data.cate) : undefined;
  form.prefix = toStr(data.prefix);
  form.code = toStr(data.code);
  form.startNo = toStr(data.startNo);
  formatParts.value = parseRuleFormat(data.ruleFormat);
  form.ruleFormat = formatParts.value.join("+");
  form.businessTable = toStr(data.businessTable);
  isEdit.value = true;
  dialogVisible.value = true;
}

function handleSubmit() {
  formRef.value.validate((valid) => {
    if (!valid) return;
    const payload = isEdit.value
      ? {
          id: toStr(form.id),
          title: toStr(form.title),
          cate: toStr(form.cate),
          prefix: toStr(form.prefix),
          code: toStr(form.code),
          startNo: toStr(form.startNo),
          ruleFormat: toStr(form.ruleFormat),
          businessTable: toStr(form.businessTable),
        }
      : {
          title: toStr(form.title),
          cate: toStr(form.cate),
          prefix: toStr(form.prefix),
          code: toStr(form.code),
          startNo: toStr(form.startNo),
          ruleFormat: toStr(form.ruleFormat),
          businessTable: toStr(form.businessTable),
          status: toStr(form.status),
        };
    const apiMethod = isEdit.value ? edit : add;
    const successMsg = isEdit.value ? "编辑成功" : "新增成功";
    apiMethod(payload).then(() => {
      proxy.$modal.msgSuccess(successMsg);
      dialogVisible.value = false;
      emit("success");
    });
  });
}

const emit = defineEmits(["success"]);

defineExpose({
  open,
  openEdit,
});
</script>

<style lang="scss" scoped>
.rule-format {
  width: 100%;
}

.rule-format__tokens {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.rule-format__token,
.rule-format__clear {
  margin-left: 0;
}

.rule-format__result {
  margin-top: 8px;
  min-height: 32px;
  padding: 0 12px;
  line-height: 30px;
  border: 1px dashed #dcdfe6;
  border-radius: 4px;
  background-color: #f5f7fa;
  color: #303133;
  word-break: break-all;
}

.rule-format__placeholder {
  color: #a8abb2;
}
</style>
