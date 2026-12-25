<template>
  <div class="upload-attachment-list">
    <!-- 编辑模式：上传按钮 + 文件列表 -->
    <template v-if="!disabled">
      <!-- 批量上传模式：一次请求以 files 字段提交多个文件 -->
      <div v-if="batchUpload" class="batch-upload">
        <input
          ref="batchInputRef"
          type="file"
          multiple
          :accept="accept"
          class="batch-input"
          @change="handleBatchFileChange"
        />
        <el-button
          type="primary"
          size="small"
          :loading="batchLoading"
          @click="triggerBatchSelect"
        >
          <el-icon><Upload /></el-icon>
          点击上传
        </el-button>
        <div class="el-upload__tip">
          支持上传{{ acceptFileTypes }}格式文件，单个文件不超过{{
            limitSize
          }}MB
        </div>
        <div v-if="fileList && fileList.length" class="batch-file-list">
          <div
            v-for="(file, index) in fileList"
            :key="file.id || index"
            class="batch-file-item"
          >
            <el-icon class="file-icon"><Document /></el-icon>
            <el-link
              type="primary"
              @click="handleDownload(file)"
              title="点击下载"
            >
              {{ file.fileName || file.name }}
            </el-link>
            <el-button
              type="danger"
              link
              size="small"
              @click="handleBatchRemove(file, index)"
            >
              删除
            </el-button>
          </div>
        </div>
      </div>
      <el-upload v-else
        ref="uploadRef"
        :action="uploadUrl"
        :headers="headers"
        :auto-upload="true"
        :on-success="handleSuccess"
        :on-error="handleError"
        :before-remove="beforeRemove || undefined"
        :on-remove="handleRemove"
        :on-change="handleChange"
        :file-list="fileList"
        multiple
        :limit="limit"
        :accept="accept"
        :data="extraData"
      >
        <el-button type="primary" size="small">
          <el-icon><Upload /></el-icon>
          点击上传
        </el-button>
        <template #tip>
          <div class="el-upload__tip">
            支持上传{{ acceptFileTypes }}格式文件，单个文件不超过{{
              limitSize
            }}MB
          </div>
        </template>
      </el-upload>
    </template>

    <!-- 查看模式：仅展示文件列表 -->
    <template v-else>
      <div class="file-list-view">
        <div v-if="fileList && fileList.length > 0" class="file-items">
          <div v-for="(file, index) in fileList" :key="index" class="file-item">
            <el-icon class="file-icon"><Document /></el-icon>
            <el-link type="primary" @click="handleDownload(file)" title="点击下载">
              {{ file.fileName }}
            </el-link>
          </div>
        </div>
        <div v-else class="no-file">暂无附件</div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, watch, computed, getCurrentInstance } from "vue";
import { Upload, Document } from "@element-plus/icons-vue";
import { getToken } from "@/utils/auth";

const props = defineProps({
  // 双向绑定附件列表
  modelValue: {
    type: Array,
    default: () => [],
  },
  // 是否禁用（查看模式）
  disabled: {
    type: Boolean,
    default: false,
  },
  // 文件数量限制
  limit: {
    type: Number,
    default: 10,
  },
  // 文件大小限制(MB)
  limitSize: {
    type: Number,
    default: 10,
  },
  // 允许的文件类型
  accept: {
    type: String,
    default: ".jpg,.jpeg,.png,.gif,.bmp,.webp,.pdf,.doc,.docx,.xls,.xlsx,.txt,.ppt,.pptx,.zip,.rar",
  },
  // 上传接口地址
  action: {
    type: String,
    default: "uploadAtta",
  },
  // 额外的上传参数
  extraData: {
    type: Object,
    default: () => ({}),
  },
  // 删除前回调（可选，返回 false 或 Promise.reject 可阻止删除）
  beforeRemove: {
    type: Function,
    default: null,
  },
  // 是否启用批量上传（一次请求提交全部所选文件）
  batchUpload: {
    type: Boolean,
    default: false,
  },
  // 批量上传方法（接收 File[]，返回附件列表或单个附件）
  uploadRequest: {
    type: Function,
    default: null,
  },

});

const emit = defineEmits(["update:modelValue", "change", "downloadApi", "uploadSuccess"]);

// 获取全局实例
const { proxy } = getCurrentInstance();

// 上传地址
const uploadUrl = computed(() => {
  const baseUrl = import.meta.env.VITE_APP_BASE_API || "";
  return baseUrl + "/" + props.action;
});

// 根据 accept 属性生成文件格式提示
const acceptFileTypes = computed(() => {
  if (!props.accept) return "";
  return props.accept
    .split(",")
    .map((ext) => ext.replace(".", "").toUpperCase())
    .join("、");
});

// 请求头
const headers = ref({
  Authorization: "Bearer " + getToken(),
});

// 文件列表 - 存储后端返回的完整数据
const fileList = ref([]);
const uploadRef = ref(null);
const batchInputRef = ref(null);
const batchLoading = ref(false);

// 判断两个附件列表内容是否一致（按 id + 文件名）
// 用于识别“组件自身 emit 后父组件 v-model 回写”的场景：跳过重建可保持 :file-list 引用不变，
// 避免 el-upload 内部还在上传/展示的并发文件项被覆盖——
// 多文件并发上传时，覆盖会导致后续响应的 on-success 因内部列表找不到 uid 被 el-upload 丢弃（页面只显示一个文件）
function isSameAttachmentList(a, b) {
  if (!Array.isArray(a) || a.length !== b.length) return false;
  const key = (item) => `${item?.id ?? ""}|${item?.fileName || item?.name || ""}`;
  return a.every((item, index) => key(item) === key(b[index]));
}

// 监听外部值变化
watch(
  () => props.modelValue,
  (val) => {
    if (val && Array.isArray(val)) {
      // 非空且与当前列表内容一致 → 是上传/删除后父组件的 v-model 回写，跳过重建；
      // 空列表不跳过，确保重新打开弹窗时能清空 el-upload 内部残留
      if (val.length > 0 && isSameAttachmentList(val, fileList.value)) return;
      fileList.value = val.map((item, index) => ({
        sort: item.sort || index + 1,
        name: item.fileName || item.name || "",
        ...item
      }));
    } else {
      fileList.value = [];
    }
  },
  { immediate: true },
);

// 文件上传成功
function handleSuccess(response, file, fileListData) {
  if (response.code === 200 && response.data) {
    const dataList = Array.isArray(response.data) ? response.data : [response.data];
    dataList.forEach((fileData) => {
      // 添加排序号
      fileData.sort = fileList.value.length + 1;
      fileList.value.push(fileData);
      emit("uploadSuccess", fileData);
    });
    emitFileList(fileList.value);
    proxy.$modal.msgSuccess("上传成功");
  } else {
    proxy.$modal.msgError(response.msg || "上传失败");
  }
}

// 文件上传失败
function handleError(err, file, fileListData) {
  proxy.$modal.msgError("上传失败");
}

// 文件变化
function handleChange(file, fileListData) {
  // 不需要处理，因为上传成功时已经处理
}

// 文件删除（el-upload 组件自带的删除）
function handleRemove(file, fileListData) {
  fileList.value = fileListData.map((f) => f.response?.data || f);
  emitFileList(fileList.value);
}

// 文件下载
async function handleDownload(file) {
  emit("downloadApi", file);
}

// 批量上传：选择文件后一次性提交
function triggerBatchSelect() {
  batchInputRef.value?.click();
}

async function handleBatchFileChange(event) {
  const files = Array.from(event.target.files || []);
  event.target.value = "";
  if (!files.length) return;
  if (fileList.value.length + files.length > props.limit) {
    proxy.$modal.msgWarning(`最多上传 ${props.limit} 个文件`);
    return;
  }
  if (typeof props.uploadRequest !== "function") {
    proxy.$modal.msgError("未配置批量上传方法");
    return;
  }
  batchLoading.value = true;
  try {
    const result = await props.uploadRequest(files);
    const dataList = Array.isArray(result) ? result : [result].filter(Boolean);
    dataList.forEach((item, index) => {
      const fileData =
        typeof item === "object"
          ? { ...item }
          : { id: item, fileName: files[index]?.name || "" };
      if (!fileData.fileName && !fileData.name) {
        fileData.fileName = files[index]?.name || "附件";
      }
      fileData.sort = fileList.value.length + 1;
      fileList.value.push(fileData);
      emit("uploadSuccess", fileData);
    });
    emitFileList(fileList.value);
    proxy.$modal.msgSuccess("上传成功");
  } catch (error) {
    // 请求拦截器已统一提示错误
  } finally {
    batchLoading.value = false;
  }
}

// 批量上传模式删除文件
async function handleBatchRemove(file, index) {
  if (props.beforeRemove) {
    try {
      const allowed = await props.beforeRemove(file);
      if (allowed === false) return;
    } catch (error) {
      return;
    }
  }
  const nextList = fileList.value.filter((_, i) => i !== index);
  fileList.value = nextList;
  emitFileList(nextList);
}

// 发送文件列表到父组件
function emitFileList(list) {
  emit("update:modelValue", list);
  emit("change", list);
}

// 暴露方法给父组件调用
defineExpose({
  // 清空文件列表
  clearFiles: () => {
    fileList.value = [];
    uploadRef.value?.clearFiles();
  },
  // 获取当前文件列表
  getFileList: () => fileList.value,
});
</script>

<style scoped lang="scss">
.upload-attachment-list {
  width: 100%;
}

.file-list-view {
  padding: 10px;
  background-color: #f5f7fa;
  border-radius: 4px;
  min-height: 40px;
}

.file-items {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.file-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.file-icon {
  color: #909399;
  font-size: 16px;
}

.no-file {
  color: #909399;
  font-size: 14px;
}

.el-upload__tip {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
}
.batch-upload {
  .batch-input {
    display: none;
  }

  .el-upload__tip {
    margin-top: 8px;
    color: #909399;
    font-size: 12px;
  }

  .batch-file-list {
    margin-top: 12px;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 8px;
    background-color: #fafafa;
  }

  .batch-file-item {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 10px;
    margin-bottom: 6px;
    background-color: #fff;
    border: 1px solid #e4e7ed;
    border-radius: 6px;

    &:last-child {
      margin-bottom: 0;
    }

    .el-link {
      flex: 1;
      text-align: left;
      word-break: break-all;
    }
  }
}

// 上传列表样式 - 只在有文件时显示边框背景
:deep(.el-upload-list:not(:empty)) {
  margin-top: 12px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  padding: 8px;
  background-color: #fafafa;
}

:deep(.el-upload-list) {
  .el-upload-list__item {
    margin: 0;
    margin-bottom: 6px;
    padding: 10px 12px;
    border-radius: 6px;
    background-color: #fff;
    border: 1px solid #e4e7ed;
    transition: all 0.3s ease;

    &:last-child {
      margin-bottom: 0;
    }

    &:hover {
      border-color: #409eff;
      box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
    }

    // 文件图标
    .el-upload-list__item-name {
      display: flex;
      align-items: center;
      padding-left: 0;
      color: #303133;
      font-size: 14px;
      font-weight: 500;
      margin-right: 8px;

      .el-icon {
        margin-right: 8px;
        color: #409eff;
        font-size: 18px;
      }
    }

    // 状态图标（成功/失败）
    .el-icon--close {
      top: 50%;
      right: 8px;
      transform: translateY(-50%);
      color: #909399;
      font-size: 16px;
      transition: all 0.3s ease;

      &:hover {
        color: #f56c6c;
        transform: translateY(-50%) scale(1.2);
      }
    }

    // 上传进度条
    .el-progress {
      position: absolute;
      bottom: 6px;
      left: 12px;
      right: 12px;
      width: calc(100% - 24px);

      .el-progress__text {
        font-size: 12px !important;
      }

      .el-progress-bar__outer {
        background-color: #e4e7ed;
      }
    }

    // 上传成功状态
    &.is-success {
      .el-upload-list__item-status-label {
        right: 32px;
        top: 50%;
        transform: translateY(-50%);

        .el-icon-circle-check {
          color: #67c23a;
          font-size: 18px;
        }
      }
    }
  }
}

</style>
