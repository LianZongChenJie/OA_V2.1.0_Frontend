<template>
  <div class="tabs-container">
    <TableList
      :api="getPageList"
      :columns="columns"
      :operation-column="operationColumn"
      :toolbar-buttons="headerButs"
      :params="{ isTicket: 1, tab: type }"
      row-key="id"
      ref="tableList"
    >
      <template #invoiceType="{ row }">
        <dict-tag :options="invoice_type" :value="Number(row.invoiceType)" />
      </template>
      <template #checkStatus="{ row }">
        <dict-tag :options="check_status" :value="Number(row.checkStatus)" />
      </template>
      <template #openStatus="{ row }">
        <dict-tag :options="open_status" :value="Number(row.openStatus)" />
      </template>
      <template #payStatus="{ row }">
        <dict-tag
          :options="receipt_pay_status"
          :value="Number(row.payStatus)"
        />
      </template>
    </TableList>
    <AddDialog
      ref="addDialogRef"
      @success="handleSuccess"
      :type="type"
      :label="label"
    />
    <!-- 付款详情对话框 -->
    <el-dialog
      v-model="paymentDetailVisible"
      title="付款详情"
      width="60%"
      :close-on-click-modal="false"
      @close="paymentDetailVisible = false"
      class="payment-detail-dialog"
    >
      <HaveInvoice
        v-if="paymentDetailVisible"
        :invoiceId="currentInvoiceId"
        :payStatus="currentPayStatus"
        :invoiceAmount="currentInvoiceAmount"
        :type="2"
        :label="'付款'"
      />
      <template #footer></template>
    </el-dialog>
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
  updateStatus,
} from "@/api/financial/receiptMsg";
import { columns, getHeaderButs, getOperationColumn } from "./config/colums";
import AddDialog from "./components/add.vue";
import useUserStore from "@/store/modules/user";
import HaveInvoice from "@/views/financial/paymentMsg/components/haveInvoice/index.vue";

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
const { invoice_type, check_status, open_status, receipt_pay_status } =
  proxy.useDict(
    "invoice_type",
    "check_status",
    "open_status",
    "receipt_pay_status",
  );

const route = useRoute();
const router = useRouter();
const tableList = ref(null);
const addDialogRef = ref(null);
const paymentDetailVisible = ref(false);
const currentInvoiceId = ref(null);
const currentPayStatus = ref(null);
const currentInvoiceAmount = ref(null); // 当前发票金额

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

/** 开票按钮操作 */
async function handleOpen(row) {
  try {
    await proxy.$modal.confirm("确认开票吗？");
    await updateStatus({ id: row.id, openStatus: 1 });
    proxy.$modal.msgSuccess("开票成功");
    handleSuccess();
  } catch (e) {
    console.error("开票失败", e);
  }
}

/** 付款详情按钮操作 */
async function handlePaymentDetail(row) {
  currentInvoiceId.value = row.id;
  currentPayStatus.value = row.payStatus;
  currentInvoiceAmount.value = row.amount; // 保存发票金额
  paymentDetailVisible.value = true;
}

// 消息链接直达详情：/financial/receiptMsg?id=xxx -> 自动拉取详情并弹窗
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
  handleOpen,
  handlePaymentDetail,
  userStore.id
);
</script>
<style lang="scss" scoped>
.tabs-container {
  height: calc(100% - 80px);
}
</style>
<style lang="scss">
// 付款详情弹窗滚动样式
.payment-detail-dialog {
  .el-dialog__body {
    max-height: 70vh;
    min-height: 30vh;
    overflow-y: auto;
  }
}
.el-dialog__footer {
  border-top:none;
  box-shadow: none;
}
</style>
