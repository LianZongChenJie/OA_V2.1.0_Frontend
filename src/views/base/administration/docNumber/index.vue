<template>
  <div class="main-content">
    <TableList
      :api="getPageList"
      :columns="columns"
      :operation-column="operationColumn"
      :toolbar-buttons="headerButs"
      row-key="id"
      ref="tableList"
    >
      <template #cate="{ row }">
        {{ formatOptionLabel(CATE_OPTIONS, row.cate) }}
      </template>
      <template #status="{ row }">
        {{ formatOptionLabel(STATUS_OPTIONS, row.status) }}
      </template>
    </TableList>
    <AddDialog ref="addDialogRef" @success="handleSuccess" />
    <GeneratedDialog ref="generatedDialogRef" />
  </div>
</template>

<script setup>
import { ref, getCurrentInstance } from "vue";
import TableList from "@/components/tableList/index.vue";
import { getPageList, updateStatus, del } from "@/api/administration/docNumber";
import {
  getColumns,
  getHeaderButs,
  getOperationColumn,
  CATE_OPTIONS,
  STATUS_OPTIONS,
  formatOptionLabel,
} from "./config/columns";
import AddDialog from "./components/add.vue";
import GeneratedDialog from "./components/generated.vue";

const { proxy } = getCurrentInstance();

const tableList = ref(null);
const addDialogRef = ref(null);
const generatedDialogRef = ref(null);

/** 新增按钮操作 */
function handleAdd() {
  addDialogRef.value.open();
}

/** 编辑按钮操作（列表行已含编辑所需全部字段） */
function handleEdit(row) {
  addDialogRef.value.openEdit(row);
}

/** 已生成的文号按钮操作 */
function handleGenerated(row) {
  generatedDialogRef.value.open(row);
}

/** 禁用/启用按钮操作 */
async function handleToggleStatus(row) {
  const isEnabled = Number(row.status) === 1;
  const newStatus = isEnabled ? "0" : "1";
  try {
    await proxy.$modal.confirm(`确定要${isEnabled ? "禁用" : "启用"}该文号配置吗？`);
    const res = await updateStatus(row.id, newStatus);
    if (res) {
      proxy.$modal.msgSuccess(`${isEnabled ? "禁用" : "启用"}成功`);
      handleSuccess();
    }
  } catch (e) {
    // 取消确认或请求失败
  }
}

/** 删除按钮操作 */
async function handleDelete(row) {
  try {
    await proxy.$modal.confirm(`确认删除该文号配置吗？`);
    await del(row.id);
    proxy.$modal.msgSuccess("删除成功");
    handleSuccess();
  } catch (e) {
    // 取消确认或请求失败
  }
}

/** 新增/编辑/状态变更/删除成功回调 */
function handleSuccess() {
  tableList.value.refresh();
}

const columns = getColumns();
const headerButs = getHeaderButs(handleAdd);
const operationColumn = getOperationColumn(
  handleGenerated,
  handleEdit,
  handleToggleStatus,
  handleDelete
);
</script>

<style lang="scss" scoped>
.main-content {
  height: 100%;
}
</style>
