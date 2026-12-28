<template>
  <el-dialog
    title="查看开票"
    v-model="dialogVisible"
    width="50%"
    append-to-body
    class="documents-dialog"
    @close="handleClose"
  >
    <FormData
      ref="formDataRef"
      :readonly="true"
    />

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">
          关 闭
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="InvoiceMsgDetail">
import { ref, nextTick } from "vue";
import FormData from "./formData.vue";

const dialogVisible = ref(false);
const formDataRef = ref(null);
const currentData = ref(null);

/** 关闭弹窗 */
function handleClose() {
  formDataRef.value?.resetForm();
  currentData.value = null;
}

/** 显示弹窗 - 查看模式 */
function openView(data) {
  currentData.value = data;
  dialogVisible.value = true;

  nextTick(() => {
    formDataRef.value?.resetForm();
    formDataRef.value?.setFormData(data);
  });
}

defineExpose({
  openView,
});
</script>

<style>
/* dialog 使用 append-to-body 后会挂载到 body 下，scoped 样式无法穿透，需要使用非 scoped 样式 */
.documents-dialog .el-dialog {
  max-height: 88vh;
  display: flex;
  flex-direction: column;
}

.documents-dialog .el-dialog__body {
  max-height: calc(88vh - 120px);
  overflow-y: auto;
}
.dialog-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
}
.el-dialog__footer {
  border-top: 1px solid #f7f7f7;
  box-shadow: 0 -2px 8px rgba(0, 0, 0, 0.06);
  padding: 20px;
}
</style>
