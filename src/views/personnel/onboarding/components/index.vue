<template>
  <div class="tabs-container">
    <TableList
      :api="getPageList"
      :columns="columns"
      :operation-column="operationColumn"
      :toolbar-buttons="headerButs"
      :params="{ tab: type }"
      :page-size="20"
      row-key="id"
      ref="tableList"
    >
      <template #checkStatus="{ row }">
        <dict-tag :options="check_status" :value="Number(row.checkStatus)" />
      </template>
      <template #confirmStatus="{ row }">
        <el-tag v-if="Number(row.confirmStatus) === 1" type="success">已入职</el-tag>
        <el-tag v-else type="info">未入职</el-tag>
      </template>
      <template #createTime="{ row }">
        <el-tooltip :content="row.createTime" placement="top">
          <span class="ellipsis-text">{{ row.createTime || '-' }}</span>
        </el-tooltip>
      </template>
      <template #checkName="{ row }">
        <el-tooltip :content="row.checkName" placement="top">
          <span class="ellipsis-text">{{ row.checkName || '-' }}</span>
        </el-tooltip>
      </template>
    </TableList>
    <OnboardingDialog ref="dialogRef" @success="handleSuccess" />
    <EntryDialog ref="entryDialogRef" @success="handleSuccess" />
  </div>
</template>

<script setup>
import { ref, getCurrentInstance, watch, nextTick } from "vue";
import { useRoute, useRouter } from "vue-router";
import TableList from "@/components/tableList/index.vue";
import useUserStore from "@/store/modules/user";
import { getPageList, getDetail, exportData, del } from "@/api/personnel/onboarding";
import { approval } from "@/api/common/approval";
import { columns, getHeaderButs, getOperationColumn } from "./config/colums";
import OnboardingDialog from "./components/add.vue";
import EntryDialog from "./components/EntryDialog.vue";

const props = defineProps({
  type: {
    type: [String, Number],
    required: true,
  },
});

const { proxy } = getCurrentInstance();
const { check_status } = proxy.useDict("check_status");
const userStore = useUserStore();
const route = useRoute();
const router = useRouter();
const tableList = ref(null);
const dialogRef = ref(null);
const entryDialogRef = ref(null);

/** 新增按钮操作 */
function handleAdd() {
  dialogRef.value.open();
}

/** 编辑按钮操作（仅未提交审批的草稿态）
 *  先拉完整详情再回填：列表行数据不含 nativePlace(城市名称)，
 *  编辑弹窗需据此反查级联城市 ID，直接用 row 会导致城市无法回显。 */
async function handleEdit(row) {
  try {
    const res = await getDetail(row.id);
    dialogRef.value.openEdit(res?.data || res);
  } catch (e) {
    // 详情接口异常时退化为用行数据打开，保证编辑入口可用
    dialogRef.value.openEdit(row);
  }
}

/** 查看按钮操作（列表接口已返回完整字段，直接使用行数据） */
function handleView(row) {
  dialogRef.value.openView(row);
}

/** 确认入职按钮操作 */
function handleEntry(row) {
  entryDialogRef.value.open(row);
}

/** 撤回按钮操作：走公共 approval（PUT /basicdata/check），checkStatus=3 */
function handleRevoke(row) {
  proxy.$modal
    .confirm("确认撤回该入职申请吗？")
    .then(() =>
      approval({
        actionId: row.id,
        flowId: row.checkFlowId,
        checkNode: row.checkStepSort,
        checkStatus: 3,
        content: "撤回申请",
      })
    )
    .then(() => {
      proxy.$modal.msgSuccess("撤回成功");
      handleSuccess();
    })
    .catch(() => {});
}

/** 删除按钮操作 */
function handleDelete(row) {
  proxy.$modal
    .confirm("确认删除该入职申请吗？")
    .then(() => del(row.id))
    .then(() => {
      proxy.$modal.msgSuccess("删除成功");
      handleSuccess();
    })
    .catch(() => {});
}

/** 导出按钮操作 */
async function handleExport() {
  const queryParams = tableList.value.getQueryParams();
  try {
    const res = await exportData(queryParams);
    const blob = new Blob([res]);
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `入职申请导出_${proxy.parseTime(new Date(), "{y}-{m}-{d}")}.xlsx`;
    link.click();
    window.URL.revokeObjectURL(url);
  } catch (e) {
    proxy.$modal.msgError("导出失败");
  }
}

/** 操作成功回调 */
function handleSuccess() {
  tableList.value.refresh();
}

// 消息链接直达详情：/personnel/onboarding?id=xxx -> 自动拉取详情并弹窗
async function openDetailById(id) {
  if (!id) return;
  const res = await getDetail(id);
  if (res) {
    dialogRef.value?.openView(res.data || res);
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

const allHeaderButs = getHeaderButs(handleAdd, handleExport);
const headerButs = allHeaderButs.filter((btn) => btn.isShow?.() !== false);
const operationColumn = getOperationColumn(
  {
    onEdit: handleEdit,
    onView: handleView,
    onEntry: handleEntry,
    onRevoke: handleRevoke,
    onDelete: handleDelete,
  },
  () => userStore.id
);
</script>

<style lang="less" scoped>
.tabs-container {
  height: calc(100% - 80px);
}
.ellipsis-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  vertical-align: bottom;
}
</style>
