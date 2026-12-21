<template>
  <div class="tabs-container">
    <TableList
      :api="getPageList"
      :columns="columns"
      :operation-column="operationColumn"
      :toolbar-buttons="headerButs"
      :params="{ tab: type }"
      row-key="id"
      ref="tableList"
    >
      <template #checkStatus="{ row }">
        <dict-tag :options="check_status" :value="Number(row.checkStatus)" />
      </template>
      <template #types="{ row }">
        <dict-tag
          :options="procurement_contract_types"
          :value="Number(row.types)"
        />
      </template>
      <template #effTime="{ row }">
        {{ row.startTime }} ~ {{ row.endTime }}
      </template>
    </TableList>
    <AddDialog
      ref="addDialogRef"
      @success="handleSuccess"
      :type="type"
      :label="label"
    />
  </div>
</template>
<script setup>
import { reactive, ref, getCurrentInstance, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import TableList from "@/components/tableList/index.vue";
import {
  getPageList,
  getDetail,
  del,
} from "@/api/contract/procurementContract";
import { archive, stop, invalid } from "@/api/contract/salesContract";
import { columns, getHeaderButs, getOperationColumn } from "./config/colums";
import AddDialog from "./components/add.vue";

const props = defineProps({
  type: {
    type: [String, Number],
    required: true,
  },
  label: {
    type: String,
    required: true,
  },
});

const { proxy } = getCurrentInstance();
const { check_status, procurement_contract_types } = proxy.useDict(
  "check_status",
  "procurement_contract_types",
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

/** 新增成功回调 */
function handleSuccess() {
  tableList.value.refresh();
}

/** 删除按钮操作 */
async function handleDelete(row) {
  try {
    await proxy.$modal.confirm("确认删除该合同吗？");
    await del(row.id);
    proxy.$modal.msgSuccess("删除成功");
    handleSuccess();
  } catch (e) {
    console.error("删除失败", e);
  }
}

/** 归档按钮操作 */
async function handleArchive(row) {
  try {
    await proxy.$modal.confirm("确认归档该合同吗？");
    await archive({
      contractType: "purchase",
      contractId: row.id,
    });
    proxy.$modal.msgSuccess("归档成功");
    handleSuccess();
  } catch (e) {
    console.error("归档失败", e);
  }
}

/** 终止按钮操作 */
async function handleStop(row) {
  proxy.$prompt("请输入终止原因", "终止合同", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    inputPattern: /\S+/,
    inputErrorMessage: "终止原因不能为空",
  }).then(async ({ value }) => {
    try {
      await stop({
        type: "purchase",
        id: row.id,
        stopStatus: 1,
        stopRemark: value,
      });
      proxy.$modal.msgSuccess("终止成功");
      handleSuccess();
    } catch (e) {
      console.error("终止失败", e);
    }
  }).catch(() => {});
}

/** 作废按钮操作 */
async function handleVoid(row) {
  proxy.$prompt("请输入作废原因", "作废合同", {
    confirmButtonText: "确定",
    cancelButtonText: "取消",
    inputPattern: /\S+/,
    inputErrorMessage: "作废原因不能为空",
  }).then(async ({ value }) => {
    try {
      await invalid({
        type: "purchase",
        id: row.id,
        voidStatus: 1,
        voidRemark: value,
      });
      proxy.$modal.msgSuccess("作废成功");
      handleSuccess();
    } catch (e) {
      console.error("作废失败", e);
    }
  }).catch(() => {});
}

// 消息链接直达详情：/contract/procurementContract?id=xxx -> 自动拉取详情并弹窗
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
  handleView,
  handleDelete,
  handleArchive,
  handleStop,
  handleVoid,
);
</script>
<style lang="scss" scoped>
.tabs-container {
  height: calc(100% - 80px);
}
</style>
