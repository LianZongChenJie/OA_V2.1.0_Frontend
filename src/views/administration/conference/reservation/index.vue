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
      <template #checkStatus="{ row }">
        <dict-tag :options="check_status" :value="row.checkStatus" />
      </template>
      <template #createTime="{ row }">
        <span>{{ row.createTime }}</span>
      </template>
    </TableList>
    <AddDialog ref="addDialogRef" @success="handleSuccess" />
  </div>
</template>

<script setup>
import { ref, getCurrentInstance, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import TableList from "@/components/tableList/index.vue";
import { getPageList, getDetail, deletereward } from "@/api/administration/conference/reservation/index.js";
import { columns, getHeaderButs, getOperationColumn } from "./config/columns";
import AddDialog from "./components/add.vue";
import useUserStore from "@/store/modules/user";

const { proxy } = getCurrentInstance();
const userStore = useUserStore();
const { check_status } = proxy.useDict("check_status");
const route = useRoute();
const router = useRouter();
const tableList = ref(null);
const addDialogRef = ref(null);

function handleAdd() {
  addDialogRef.value.open();
}

// 编辑 - 必须调用 getDetail 获取完整数据
async function handleEdit(row) {
  const realRow = Array.isArray(row) ? row[0] : row;
  // 关键：调用 getDetail 获取完整数据（包含审批字段）
  const res = await getDetail(realRow.id);
  if (res) {
    addDialogRef.value.openEdit(res.data || res);
  }
}

// 查看 - 必须调用 getDetail 获取完整数据
async function handleView(row) {
  const realRow = Array.isArray(row) ? row[0] : row;
  // 关键：调用 getDetail 获取完整数据（包含审批字段）
  const res = await getDetail(realRow.id);
  if (res) {
    addDialogRef.value.openView(res.data || res);
  }
}

async function handleDelete(row) {
  const realRow = Array.isArray(row) ? row[0] : row;
  proxy.$modal.confirm("确定删除该会议室预定吗？").then(async () => {
    await deletereward(realRow.id);
    proxy.$modal.msgSuccess("删除成功");
    tableList.value.refresh();
  }).catch(() => {});
}

function handleSuccess() {
  tableList.value.refresh();
}

// 消息链接直达详情：/administration/conference/reservation?id=xxx -> 自动拉取详情并弹窗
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
const operationColumn = getOperationColumn(handleEdit, handleView, handleDelete, userStore.id);
</script>