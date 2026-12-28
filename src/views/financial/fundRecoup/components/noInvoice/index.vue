<template>
  <div class="tabs-container">
    <TableList
      :api="getPageList"
      :columns="columns"
      :operation-column="operationColumn"
      :toolbar-buttons="headerButs"
      :params="{ invoiceType: 0 }"
      row-key="id"
      ref="tableList"
    >
      <template #invoiceType="{ row }">
        <dict-tag :options="invoice_type" :value="Number(row.invoiceType)" />
      </template>
      <template #invoiceSubject="{ row }">
        {{ resolveSubjectName(row.invoiceSubject) }}
      </template>
      <template #openStatus="{ row }">
        <dict-tag :options="open_status" :value="Number(row.openStatus)" />
      </template>
      <template #enterStatus="{ row }">
        <dict-tag :options="enter_status" :value="Number(row.enterStatus)" />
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
import { reactive, ref, getCurrentInstance, watch, nextTick, onMounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import TableList from "@/components/tableList/index.vue";
import { getPageList, getDetail, del } from "@/api/financial/invoiceMsg";
import { getPageList as getEnterprisePageList } from "@/api/base/common/businessEntity/index.js";
import { columns, getHeaderButs, getOperationColumn } from "./config/colums";
import AddDialog from "./components/add.vue";
import useUserStore from "@/store/modules/user";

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
const userStore = useUserStore();
const { invoice_type, open_status, enter_status } = proxy.useDict(
  "invoice_type",
  "open_status",
  "enter_status",
);

const route = useRoute();
const router = useRouter();
const tableList = ref(null);
const addDialogRef = ref(null);
const enterpriseOptions = ref([]);

/** 加载企业主体列表，用于收款主体列显示名称 */
function getEnterpriseList() {
  getEnterprisePageList({ pageNum: 1, pageSize: 1000 }).then((response) => {
    enterpriseOptions.value = response.rows || [];
  });
}

/** 收款主体：接口存主体ID，匹配到则显示名称，否则原样展示 */
function resolveSubjectName(value) {
  if (value === undefined || value === null || value === "") return "-";
  const found = enterpriseOptions.value.find((item) => String(item.id) === String(value));
  return found?.title || value;
}

onMounted(() => {
  getEnterpriseList();
});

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
    await proxy.$modal.confirm("确认删除该发票吗？");
    await del(row.id);
    proxy.$modal.msgSuccess("删除成功");
    handleSuccess();
  } catch (e) {
    console.error("删除失败", e);
  }
}

// 消息链接直达详情：/financial/fundRecoup?id=xxx -> 自动拉取详情并弹窗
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
  userStore.id,
);
</script>
<style lang="scss" scoped>
.tabs-container {
  height: calc(100% - 80px);
}
</style>
