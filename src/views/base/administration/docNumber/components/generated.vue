<template>
  <el-dialog
    :title="`已生成的文号${ruleName ? ' - ' + ruleName : ''}`"
    v-model="dialogVisible"
    width="800px"
    append-to-body
    @close="handleClose"
  >
    <div class="filter-bar">
      <span class="filter-label">所属年份：</span>
      <el-date-picker
        v-model="queryParams.docYear"
        type="year"
        value-format="YYYY"
        placeholder="请选择所属年份"
        :clearable="false"
        style="width: 160px"
        @change="handleYearChange"
      />
    </div>
    <el-table
      v-loading="loading"
      :data="list"
      border
      stripe
      size="small"
    >
      <el-table-column type="index" label="序号" width="60" align="center" />
      <el-table-column prop="name" label="文号" min-width="200" show-overflow-tooltip />
      <el-table-column prop="docYear" label="所属年份" width="110" align="center" />
      <el-table-column prop="serial" label="流水号" width="90" align="center" />
      <el-table-column prop="adminName" label="生成人" width="120" align="center" />
      <el-table-column prop="createTime" label="生成时间" width="180" align="center" />
    </el-table>
    <div class="pagination-wrapper">
      <el-pagination
        v-model:current-page="queryParams.pageNum"
        v-model:page-size="queryParams.pageSize"
        :total="total"
        :page-sizes="[10, 20, 50]"
        layout="total, sizes, prev, pager, next, jumper"
        @size-change="handleQuery"
        @current-change="handleQuery"
      />
    </div>
    <template #footer>
      <div class="dialog-footer">
        <el-button @click="dialogVisible = false">关 闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup name="GeneratedDocNumber">
import { ref, reactive } from "vue";
import { getGeneratedList } from "@/api/administration/docNumber";

const dialogVisible = ref(false);
const loading = ref(false);
const ruleId = ref(undefined);
const ruleName = ref("");
const list = ref([]);
const total = ref(0);

const queryParams = reactive({
  docYear: String(new Date().getFullYear()),
  pageNum: 1,
  pageSize: 10,
});

function handleQuery() {
  if (!ruleId.value) return;
  loading.value = true;
  getGeneratedList({
    ruleId: String(ruleId.value),
    docYear: String(queryParams.docYear || ""),
    pageNum: String(queryParams.pageNum),
    pageSize: String(queryParams.pageSize),
  })
    .then((res) => {
      list.value = res?.rows || [];
      total.value = res?.total ?? 0;
    })
    .finally(() => {
      loading.value = false;
    });
}

function handleYearChange() {
  queryParams.pageNum = 1;
  handleQuery();
}

function handleClose() {
  ruleId.value = undefined;
  ruleName.value = "";
  list.value = [];
  total.value = 0;
  queryParams.docYear = String(new Date().getFullYear());
  queryParams.pageNum = 1;
}

function open(row) {
  ruleId.value = row?.id;
  ruleName.value = row?.title || "";
  queryParams.docYear = String(new Date().getFullYear());
  queryParams.pageNum = 1;
  dialogVisible.value = true;
  handleQuery();
}

defineExpose({ open });
</script>

<style scoped>
.filter-bar {
  display: flex;
  align-items: center;
  margin-bottom: 12px;
}
.filter-label {
  margin-right: 8px;
}
.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 12px;
}
</style>
