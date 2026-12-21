<template>
  <el-dialog
    :title="dialogTitle"
    v-model="dialogVisible"
    width="50%"
    append-to-body
    class="message-dialog"
    @close="handleClose"
  >
    <el-form 
      ref="formRef" 
      :model="form" 
      label-width="100px"
      style="margin-top:15px"
    >

      <!-- 消息类型 -->
      <el-form-item label="消息类型" prop="typesStr">
        <el-input 
          v-model="form.typesStr" 
          disabled
          style="width:100%"
        />
      </el-form-item>

      <!-- 发件人 -->
      <el-form-item label="发件人" prop="fromName">
        <el-input 
          v-model="form.fromName" 
          disabled
          style="width:100%"
        />
      </el-form-item>

      <!-- 消息主题 -->
      <el-form-item label="消息主题" prop="title">
        <el-input 
          v-model="form.title" 
          type="textarea"
          rows="3"
          disabled
          style="width:100%"
        />
      </el-form-item>

      <!-- 消息内容 -->
      <el-form-item label="消息内容" prop="content">
        <el-input 
          v-model="form.content" 
          type="textarea"
          rows="3"
          disabled
          style="width:100%"
        />
      </el-form-item>

      <!-- 发件时间 -->
      <el-form-item label="发件时间" prop="createTime">
        <el-input 
          v-model="form.createTime" 
          disabled
          style="width:100%"
        />
      </el-form-item>

      <!-- 消息链接 -->
      <el-form-item v-if="form.msgLink" label="相关链接">
        <el-button type="primary" link @click="handleOpenLink">查看相关链接</el-button>
      </el-form-item>

    </el-form>

    <template #footer>
      <div style="text-align:center">
        <el-button @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, reactive, computed, getCurrentInstance } from "vue";
import { setRead } from "@/api/message/receipt/index.js";

const { proxy } = getCurrentInstance();

const dialogVisible = ref(false);
const formRef = ref(null);

// 保存当前查看的消息ID，用于标记已读
const currentMessageId = ref(null);

const form = reactive({
  typesStr: "",      // 消息类型（系统消息/用户消息）
  fromName: "",      // 发件人
  title: "",         // 消息主题
  content: "",       // 消息内容
  createTime: "",    // 发件时间
  msgLink: ""        // 消息模板配置的跳转链接
});

const dialogTitle = computed(() => "查看消息");

function reset() {
  Object.assign(form, {
    typesStr: "",
    fromName: "",
    title: "",
    content: "",
    createTime: "",
    msgLink: ""
  });
  currentMessageId.value = null;
}

function handleClose() {
  reset();
  dialogVisible.value = false;
}

// 查看消息
async function openView(data) {
  reset();
  
  // 设置四个字段的值
  form.typesStr = data.fromUid === 0 ? '系统消息' : '用户消息';
  form.fromName = data.fromName || (data.fromUid === 0 ? '系统' : '');
  form.title = data.title || '';
  form.content = data.content || '';
  form.createTime = data.createTime || '';
  form.msgLink = data.msgLink || '';
  

  
  // 保存消息ID
  currentMessageId.value = data.id;
  
  dialogVisible.value = true;
  
  // 调用 setRead 接口标记为已读
  if (currentMessageId.value) {
    try {
      await setRead(currentMessageId.value);
      // 触发成功回调，通知父组件刷新列表
      emit("success");
    } catch (error) {
      console.error("标记已读失败:", error);
    }
  }
}

function handleOpenLink() {
  if (!form.msgLink) return;
  // openPage 内部用 router.push({ path, query })，path 里拼 ?id=xxx 会被丢弃，
  // 需把 query 拆出来作为第三个参数传入（兼容 /xxx?id=1 与纯 path 两种链接）
  const [path, queryString] = String(form.msgLink).split("?");
  let params;
  if (queryString) {
    params = {};
    new URLSearchParams(queryString).forEach((value, key) => {
      params[key] = value;
    });
  }
  // tab 标题取目标路由的真实菜单名（如"销售合同"），而非写死的"相关链接"；
  // 路由由后端菜单动态注入，取不到时回退到"相关链接"
  const resolved = proxy.$router.resolve({ path });
  const title = resolved?.meta?.title || "相关链接";
  proxy.$tab.openPage(title, path, params);
}

// 收件箱不需要编辑和新增
function open() {
  console.warn("收件箱不支持新增消息");
}

function openEdit(data) {
  openView(data);
}

const emit = defineEmits(["success"]);
defineExpose({ open, openEdit, openView });
</script>

<style scoped>
.message-dialog.el-dialog {
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}
.message-dialog .el-dialog__body {
  overflow-y: auto;
  max-height: calc(90vh - 120px);
}
:deep(.el-textarea__inner) {
  min-height: 80px;
}
</style>