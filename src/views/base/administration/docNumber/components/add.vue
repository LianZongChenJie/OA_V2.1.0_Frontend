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
          placeholder="请输入文号规则编码"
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

const dialogVisible = ref(false);
const formRef = ref(null);
const isEdit = ref(false);

const form = reactive({
  id: undefined,
  title: "",
  cate: undefined,
  prefix: "",
  code: "",
  startNo: "",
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
  status: [{ required: true, message: "请选择状态", trigger: "change" }],
};

const toStr = (val) => (val === undefined || val === null ? "" : String(val));

function reset() {
  form.id = undefined;
  form.title = "";
  form.cate = undefined;
  form.prefix = "";
  form.code = "";
  form.startNo = "";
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
          businessTable: toStr(form.businessTable),
        }
      : {
          title: toStr(form.title),
          cate: toStr(form.cate),
          prefix: toStr(form.prefix),
          code: toStr(form.code),
          startNo: toStr(form.startNo),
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
