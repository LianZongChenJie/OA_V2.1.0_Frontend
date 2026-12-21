<template>
  <el-dialog
    v-model="visible"
    title="确认入职"
    width="50%"
    append-to-body
    class="entry-dialog"
    @close="handleClose"
    :close-on-click-modal="false"
    :show-close="true"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="110px"
      style="margin-top: 15px"
    >
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="登录账号" prop="userName" required>
            <el-input
              v-model="form.userName"
              placeholder="请输入登录账号"
              autocomplete="off"
              name="entry-login-account"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="登录密码" prop="password" required>
            <el-input
              v-model="form.password"
              placeholder="请输入密码"
              show-password
              autocomplete="new-password"
              name="entry-new-password"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="归属部门" prop="deptId" required>
            <DeptCascader
              v-model="form.deptId"
              :readonly="false"
              :emit-path="false"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="岗位" prop="postId" required>
            <el-select
              v-model="form.postId"
              placeholder="请选择岗位"
              style="width: 100%"
              filterable
              clearable
              @focus="loadPostList"
            >
              <el-option
                v-for="item in postOptions"
                :key="item.postId || item.id"
                :label="item.postName"
                :value="item.postId || item.id"
              />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <!-- 职位不单独展示：与「岗位」语义重复，positionId 由行数据带入提交（同简历库确认入职弹窗） -->
        <el-col :span="12">
          <el-form-item label="角色" prop="roleIds" required>
            <el-select
              v-model="form.roleIds"
              multiple
              placeholder="请选择角色"
              style="width: 100%"
              filterable
              clearable
              @focus="loadRoleList"
            >
              <el-option
                v-for="item in roleOptions"
                :key="item.id || item.roleId"
                :label="item.roleName"
                :value="item.id || item.roleId"
              />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="身份类型" prop="isStaff" required>
            <el-select v-model="form.isStaff" placeholder="请选择" style="width: 100%">
              <el-option label="企业员工" value="1" />
              <el-option label="劳务派遣" value="2" />
              <el-option label="兼职员工" value="3" />
            </el-select>
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="用户类型" prop="userType" required>
            <el-select v-model="form.userType" placeholder="请选择" style="width: 100%">
              <el-option label="正式" value="1" />
              <el-option label="试用" value="2" />
              <el-option label="实习" value="3" />
            </el-select>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="昵称" prop="nickName" required>
            <el-input
              v-model="form.nickName"
              placeholder="自动从入职申请获取，可修改"
            />
          </el-form-item>
        </el-col>
      </el-row>

      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="邮箱" prop="email">
            <el-input
              v-model="form.email"
              placeholder="默认取自入职申请，可修改"
            />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="入职日期" prop="entryTime" required>
            <el-date-picker
              v-model="form.entryTime"
              type="date"
              placeholder="请选择入职日期"
              style="width: 100%"
              value-format="YYYY-MM-DD"
            />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <template #footer>
      <div style="text-align: center">
        <el-button type="primary" @click="submit" :loading="loading">
          确认提交
        </el-button>
        <el-button @click="handleClose">关闭</el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import {
  ref,
  reactive,
  onMounted,
  nextTick,
  getCurrentInstance,
} from "vue";
import DeptCascader from "@/components/DeptCascader/index.vue";
import { confirmEntry } from "@/api/personnel/onboarding/index.js";
import { listPost } from "@/api/system/post.js";
import { listRole } from "@/api/system/role.js";

const { proxy } = getCurrentInstance();
const emit = defineEmits(["success"]);
const visible = ref(false);
const formRef = ref(null);
const loading = ref(false);

// 下拉数据
const postOptions = ref([]); // 岗位
const roleOptions = ref([]); // 角色

// 字段名对齐 confirm-entry 接口契约
const getInitialForm = () => ({
  entryApplyId: "", // 入职申请ID（行 id）
  deptId: "", // 入职部门ID
  postId: "", // 岗位ID
  positionId: "", // 职位ID（来自行 positionId，仅提交不展示）
  roleIds: [], // 角色ID列表
  userName: "", // 登录账号
  password: "", // 登录密码
  nickName: "", // 昵称（来自行 name）
  email: "", // 邮箱（来自行 email）
  isStaff: "1", // 身份类型：1企业员工 2劳务派遣 3兼职员工
  userType: "1", // 用户类型：00系统用户 0未设置 1正式 2试用 3实习
  entryTime: null, // 入职日期 YYYY-MM-DD
});

const form = reactive(getInitialForm());

const rules = {
  userName: [{ required: true, message: "请输入登录账号", trigger: "blur" }],
  password: [{ required: true, message: "请输入密码", trigger: "blur" }],
  deptId: [{ required: true, message: "请选择部门", trigger: "change" }],
  postId: [{ required: true, message: "请选择岗位", trigger: "change" }],
  roleIds: [{ required: true, message: "请选择角色", trigger: "change" }],
  // 契约中 nickName 为必填 string，行数据可能为空，需允许手填并校验，避免提交空串触发 422
  // 邮箱按需求设为非必填（不校验、可留空）
  nickName: [{ required: true, message: "请输入昵称", trigger: "blur" }],
  isStaff: [{ required: true, message: "请选择身份类型", trigger: "change" }],
  userType: [{ required: true, message: "请选择用户类型", trigger: "change" }],
  entryTime: [{ required: true, message: "请选择入职日期", trigger: "change" }],
};

const resetForm = () => {
  const initial = getInitialForm();
  Object.keys(initial).forEach((key) => {
    form[key] = initial[key];
  });
  formRef.value?.clearValidate();
};

const loadPostList = async () => {
  if (postOptions.value.length > 0) return;
  try {
    const res = await listPost({ pageNum: 1, pageSize: 1000 });
    postOptions.value = res.rows || res.data || [];
  } catch (error) {
    console.error("加载岗位失败：", error);
  }
};

const loadRoleList = async () => {
  if (roleOptions.value.length > 0) return;
  try {
    const res = await listRole({ pageNum: 1, pageSize: 1000 });
    roleOptions.value = res.rows || res.data || [];
  } catch (error) {
    console.error("加载角色失败：", error);
  }
};

const forceLoadPostList = async () => {
  try {
    const res = await listPost({ pageNum: 1, pageSize: 1000 });
    postOptions.value = res.rows || res.data || [];
  } catch (error) {
    console.error("加载岗位失败：", error);
  }
};

const forceLoadRoleList = async () => {
  try {
    const res = await listRole({ pageNum: 1, pageSize: 1000 });
    roleOptions.value = res.rows || res.data || [];
  } catch (error) {
    console.error("加载角色失败：", error);
  }
};

onMounted(() => {
  loadPostList();
  loadRoleList();
});

/** 打开弹窗：用入职申请行数据带入申请ID、部门、职位ID、昵称、邮箱，岗位回显列表中的「入职岗位」 */
async function open(row) {
  resetForm();
  await nextTick();

  form.entryApplyId = row?.id || "";
  form.deptId = row?.entryDid ?? "";
  form.positionId = row?.positionId ?? "";
  form.userName = "";
  form.password = "";
  form.roleIds = [];
  form.nickName = row?.name || "";
  form.email = row?.email || "";
  form.isStaff = "1";
  form.userType = "1";
  form.entryTime = null;

  // 岗位/角色下拉先加载，el-select 需要 option 就绪才能回显名称
  await Promise.all([forceLoadPostList(), forceLoadRoleList()]);

  // 岗位回显列表中的「入职岗位」：优先按 positionId 匹配，否则按 positionTitle 岗位名称反查
  const posOpt = postOptions.value.find(
    (item) =>
      (row?.positionId != null &&
        String(item.postId || item.id) === String(row.positionId)) ||
      (row?.positionTitle && item.postName === row.positionTitle)
  );
  form.postId = posOpt ? posOpt.postId || posOpt.id : "";

  formRef.value?.clearValidate();
  visible.value = true;
  await nextTick();
  form.userName = "";
  form.password = "";
}

function handleClose() {
  visible.value = false;
  resetForm();
}

async function submit() {
  const valid = await formRef.value?.validate().catch(() => false);
  if (!valid) return;

  try {
    loading.value = true;
    // 严格按 confirm-entry 契约组装入参
    const params = {
      entryApplyId: Number(form.entryApplyId),
      deptId: Number(form.deptId),
      postId: Number(form.postId),
      // 字段名严格按契约 positionId（小写 d），曾误写成大写 D 导致 422；
      // 职位不在弹窗展示，行数据无职位ID时传 0，不再拦截提交
      positionId: form.positionId ? Number(form.positionId) : 0,
      roleIds: form.roleIds.map(Number),
      userName: form.userName,
      password: form.password,
      nickName: form.nickName,
      email: form.email,
      isStaff: Number(form.isStaff),
      userType: String(form.userType),
      entryTime: form.entryTime,
    };
    await confirmEntry(params);
    proxy.$modal.msgSuccess("确认入职成功");
    emit("success");
    handleClose();
  } catch (e) {
    console.error("确认入职失败：", e);
    proxy.$modal.msgError(e.message || "操作失败");
  } finally {
    loading.value = false;
  }
}

defineExpose({ open, close: handleClose });
</script>

<style>
.entry-dialog.el-dialog {
  max-height: 85vh;
  display: flex;
  flex-direction: column;
}
.entry-dialog .el-dialog__body {
  overflow-y: auto;
  overflow-x: hidden;
}
</style>
