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
      <template #status="{ row }">
        <dict-tag :options="personnel_transfer_status" :value="row.status" />
      </template>
      <template #checkStatus="{ row }">
        <dict-tag :options="check_status" :value="row.checkStatus" />
      </template>
    </TableList>
    <AddDialog ref="addDialogRef" @success="handleSuccess" />
  </div>
</template>
<script setup>
import { ref, getCurrentInstance, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import TableList from "@/components/tableList/index.vue";
import {
  getPageList,
  getDetail,
  deleteDeptChange,
  executeDeptChange,
} from "@/api/personnel/transfer/index.js";
import { columns, getHeaderButs, getOperationColumn } from "./config/columns";
import AddDialog from "./components/add.vue";

const { proxy } = getCurrentInstance();
const { personnel_transfer_status, check_status } = proxy.useDict(
  "personnel_transfer_status",
  "check_status",
);

const route = useRoute();
const router = useRouter();
const tableList = ref(null);
const addDialogRef = ref(null);

/** 新增按钮操作 */
function handleAdd() {
  addDialogRef.value.open();
}

/** 编辑按钮操作 */
async function handleEdit(row) {
  // 获取详情数据
  const res = await getDetail(row.id);
  if (res) {
    addDialogRef.value.openEdit(res.data || res);
  }
}

/** 查看按钮操作 */
async function handleView(row) {
  // 获取详情数据
  const res = await getDetail(row.id);
  if (res) {
    addDialogRef.value.openView(res.data || res);
  }
}

/** 删除按钮操作 */
async function handleDelete(row) {
  proxy.$modal
    .confirm("确定要永久删除该数据吗？删除后无法恢复！")
    .then(async () => {
      const res = await deleteDeptChange(row.id);
      if (res) {
        proxy.$modal.msgSuccess("删除成功");
        tableList.value.refresh();
      }
    })
    .catch(() => {});
}

/** 调动按钮操作 */
async function handleTransfer(row) {
  proxy.$modal
    .confirm("确定要执行该人事调动吗？")
    .then(async () => {
      const res = await executeDeptChange({ id: row.id });
      if (res) {
        proxy.$modal.msgSuccess("调动成功");
        tableList.value.refresh();
      }
    })
    .catch(() => {});
}

/** 新增成功回调 */
function handleSuccess() {
  tableList.value.refresh();
}

// 消息链接直达详情：/personnel/transfer?id=xxx -> 自动拉取详情并弹窗
async function openDetailById(id) {
  if (!id) return;
  const res = await getDetail(id);
  if (res) {
    addDialogRef.value?.openView(res.data || res);
    // id 一次性消费：弹窗打开后从 URL 移除 id，避免切走 tab 再切回时重复弹窗。
    // replace 只改 query、path 不变，AppMain 的 :key="route.path" 不会重建组件；
    // watch(route.query.id) 会再跑一次，但此时 id 为空，if(id) 挡住不会重复拉详情。
    if (route.query.id) {
      const query = { ...route.query };
      delete query.id;
      router.replace({ path: route.path, query }).catch(() => {});
    }
  }
}

watch(
  () => route.query.id,
  (id) => {
    if (id) nextTick(() => openDetailById(id));
  },
  { immediate: true }
);

const headerButs = getHeaderButs(handleAdd);
const operationColumn = getOperationColumn(
  handleEdit,
  handleDelete,
  handleView,
  handleTransfer,
);
</script>
<style lang="scss" scoped></style>
