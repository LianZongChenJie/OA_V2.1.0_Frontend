<template>
  <el-dialog v-model="visible" title="导入服务客户结算" width="500px" append-to-body @close="reset">
    <div class="import-content">
      <div class="section">
        <div class="section-label">下载模板</div>
        <div class="section-body">
          <el-button type="default" :loading="templateLoading" @click="handleDownloadTemplate">
            下载Excel模板
          </el-button>
          <div class="tips">请按模板表头填写数据；年度为 YYYY，月份为 1~12。</div>
        </div>
      </div>
      <el-divider />
      <div class="section">
        <div class="section-label">选择文件</div>
        <div class="section-body">
          <el-upload
            ref="uploadRef"
            action="#"
            :auto-upload="false"
            :limit="1"
            accept=".xlsx,.xls"
            :file-list="fileList"
            :on-change="handleFileChange"
            :on-remove="handleFileRemove"
          >
            <el-button type="success">选择Excel文件</el-button>
          </el-upload>
        </div>
      </div>
    </div>

    <template #footer>
      <el-button type="primary" :loading="importLoading" :disabled="!selectedFile" @click="handleImport">
        确认导入
      </el-button>
      <el-button @click="visible = false">取 消</el-button>
    </template>
  </el-dialog>

  <!-- 导入结果（失败明细） -->
  <el-dialog
    v-model="resultVisible"
    title="导入结果"
    width="600px"
    append-to-body
  >
    <div class="result-summary">{{ resultSummary }}</div>
    <el-table
      v-if="failData.length"
      :data="failData"
      border
      size="small"
      max-height="400"
    >
      <el-table-column prop="row" label="行号" width="80" align="center" />
      <el-table-column prop="reason" label="失败原因" show-overflow-tooltip />
    </el-table>
    <template #footer>
      <el-button type="primary" @click="resultVisible = false">关 闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, getCurrentInstance } from 'vue'
import { saveAs } from 'file-saver'
import { getTemplate, importXls } from '@/api/service/customerSettlement/index.js'
import { blobValidate } from '@/utils/ruoyi'

const { proxy } = getCurrentInstance()
const emit = defineEmits(['success'])

const visible = ref(false)
const templateLoading = ref(false)
const importLoading = ref(false)
const uploadRef = ref(null)
const fileList = ref([])
const selectedFile = ref(null)
const resultVisible = ref(false)
const resultSummary = ref('')
const failData = ref([])

function reset() {
  fileList.value = []
  selectedFile.value = null
  uploadRef.value?.clearFiles()
}

function open() {
  reset()
  visible.value = true
}

async function handleDownloadTemplate() {
  templateLoading.value = true
  try {
    const res = await getTemplate()
    if (!(await blobValidate(res))) {
      proxy.$modal.msgError('下载模板失败')
      return
    }
    saveAs(new Blob([res]), '服务客户结算导入模板.xlsx')
  } catch (error) {
    console.error(error)
    proxy.$modal.msgError('下载模板失败')
  } finally {
    templateLoading.value = false
  }
}

function handleFileChange(file) {
  selectedFile.value = file.raw
}

function handleFileRemove() {
  selectedFile.value = null
}

async function handleImport() {
  const name = selectedFile.value?.name || ''
  if (!/\.(xlsx|xls)$/i.test(name)) {
    proxy.$modal.msgWarning('请上传 .xlsx 或 .xls 文件')
    return
  }
  importLoading.value = true
  try {
    const formData = new FormData()
    formData.append('file', selectedFile.value)
    const res = await importXls(formData)
    const fails = Array.isArray(res.failData) ? res.failData : []
    visible.value = false
    emit('success')
    if (fails.length > 0) {
      resultSummary.value = `${res.message || '导入完成'}：成功 ${res.successCount || 0} 条，失败 ${res.failCount || 0} 条`
      failData.value = fails
      resultVisible.value = true
    } else {
      proxy.$modal.msgSuccess(`导入完成：成功 ${res.successCount || 0} 条，失败 ${res.failCount || 0} 条`)
    }
  } catch (error) {
    console.error(error)
    proxy.$modal.msgError('导入失败')
  } finally {
    importLoading.value = false
  }
}

defineExpose({ open })
</script>

<style scoped>
.import-content {
  padding: 10px 20px;
}

.section {
  display: flex;
  align-items: flex-start;
  margin-bottom: 10px;
}

.section-label {
  width: 80px;
  color: #606266;
  font-size: 14px;
  line-height: 32px;
  flex-shrink: 0;
}

.section-body {
  flex: 1;
}

.tips {
  margin-top: 8px;
  color: #909399;
  font-size: 13px;
}

.result-summary {
  margin-bottom: 12px;
  font-size: 14px;
  color: #303133;
}
</style>
