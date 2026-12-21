<template>
  <div class="tabs-container">
    <TableList
      :api="getPageList"
      :columns="columns"
      :operation-column="operationColumn"
      :toolbar-buttons="headerButs"
      :params="{ tab: type }"
      row-key="name"
      ref="tableList"
    >
      <template #checkStatus="{ row }">
        <dict-tag :options="check_status" :value="row.checkStatus" />
      </template>
      <template #secrets="{ row }">
        <dict-tag :options="secrets_level" :value="row.secrets" />
      </template>
      <template #urgency="{ row }">
        <dict-tag :options="urgency_level" :value="row.urgency" />
      </template>
    </TableList>
    <AddDialog ref="addDialogRef" @success="handleSuccess" />
  </div>
</template>
<script setup>
import { ref, getCurrentInstance, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import TableList from "@/components/tableList/index.vue";
import { getPageList, getDetail, del } from "@/api/administration/doc/documents";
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
const { check_status, secrets_level, urgency_level } = proxy.useDict("check_status", "secrets_level", "urgency_level");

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
    await proxy.$modal.confirm('确认删除该公文吗？');
    await del(row.id);
    proxy.$modal.msgSuccess("删除成功");
    handleSuccess();
  } catch (e) {
    console.error('删除失败', e);
  }
}

// 消息链接直达详情：/administration/doc/documents?id=xxx -> 自动拉取详情并弹窗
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
const operationColumn = getOperationColumn(handleEdit, handleView, handleDelete);
</script>
<style lang="scss" scoped>
.tabs-container {
  height: calc(100% - 80px);
}
</style>
