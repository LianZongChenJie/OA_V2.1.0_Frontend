<template>
  <el-form
    ref="formRef"
    :model="form"
    :rules="readonly ? {} : rules"
    :validate-on-rule-change="false"
    label-width="110px"
  >
    <!-- 基本信息：参考简历新增弹窗保留核心项 -->
    <div class="form-section-title">基本信息</div>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="姓名" prop="name">
          <el-input v-model="form.name" :disabled="readonly" placeholder="请输入姓名" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="性别" prop="sex">
          <el-radio-group v-model="form.sex" :disabled="readonly">
            <el-radio :label="1">男</el-radio>
            <el-radio :label="2">女</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="手机号" prop="mobile">
          <el-input v-model="form.mobile" :disabled="readonly" placeholder="请输入11位手机号" maxlength="11" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="身份证号" prop="idcard">
          <el-input v-model="form.idcard" :disabled="readonly" placeholder="请输入18位身份证号" maxlength="18" @input="handleIdcardInput" />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="邮箱" prop="email">
          <el-input v-model="form.email" :disabled="readonly" placeholder="请输入邮箱" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="所在城市" prop="city">
          <CityCascader
            v-if="!readonly"
            ref="cascaderRef"
            v-model="cityCascaderValue"
            :disabled="readonly"
            @city-change="handleCityChange"
          />
          <el-input v-else :value="form.city || '-'" disabled />
        </el-form-item>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="年龄" prop="age">
          <el-input-number
            v-if="!readonly"
            v-model="form.age"
            :min="0"
            :max="120"
            controls-position="right"
            placeholder="请输入年龄"
            style="width: 100%"
          />
          <el-input v-else :value="form.age || '-'" disabled />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="最高学历" prop="education">
          <el-select
            v-model="form.education"
            :disabled="readonly"
            placeholder="请选择最高学历"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="dict in highest_degree"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </el-select>
        </el-form-item>
      </el-col>
    </el-row>

    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="毕业院校" prop="graduateSchool">
          <el-input
            v-model="form.graduateSchool"
            :disabled="readonly"
            placeholder="请输入毕业院校"
          />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="毕业年份" prop="graduateDay">
          <el-date-picker
            v-model="form.graduateDay"
            type="year"
            :disabled="readonly"
            placeholder="请选择毕业年份"
            format="YYYY年"
            value-format="YYYY年"
            style="width: 100%"
          />
        </el-form-item>
      </el-col>
    </el-row>

    <!-- 入职信息：部门与岗位（新增时录入，详情/审批只读回显） -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-form-item label="入职部门" prop="entryDid">
          <DeptCascader
            v-model="form.entryDid"
            :readonly="readonly"
            :emit-path="false"
          />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="入职岗位" prop="positionId">
          <el-select
            v-model="form.positionId"
            :disabled="readonly"
            placeholder="请选择岗位"
            filterable
            clearable
            style="width: 100%"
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
      <el-col :span="24">
        <el-form-item label="备注" prop="personalDesc">
          <el-input
            v-model="form.personalDesc"
            :disabled="readonly"
            type="textarea"
            :rows="4"
            placeholder="请输入备注"
          />
        </el-form-item>
      </el-col>
    </el-row>

  </el-form>
</template>

<script setup name="OnboardingFormData">
import { ref, reactive, nextTick, onMounted, getCurrentInstance } from "vue";
import CityCascader from "@/components/CityCascader/index.vue";
import DeptCascader from "@/components/DeptCascader/index.vue";
import { listPost } from "@/api/system/post.js";
import { getThreeList } from "@/api/base/common/division";

const props = defineProps({
  readonly: {
    type: Boolean,
    default: false,
  },
});

const { proxy } = getCurrentInstance();
const { highest_degree } = proxy.useDict("highest_degree");

const formRef = ref(null);
const cascaderRef = ref(null);
// 城市级联选中值（省/市/区 ID 数组），用于组件绑定与回显
const cityCascaderValue = ref([]);
// 岗位下拉数据（listPost）
const postOptions = ref([]);

/** 加载岗位下拉（首次聚焦时拉取，只拉一次） */
const loadPostList = async () => {
  if (postOptions.value.length > 0) return;
  try {
    const res = await listPost({ pageNum: 1, pageSize: 1000 });
    postOptions.value = res.rows || res.data || [];
  } catch (error) {
    console.error("加载岗位失败：", error);
  }
};

onMounted(() => {
  loadPostList();
});

// 表单初始值：字段名与列表接口 /personnel/entry/list 返回字段一致，详情回显直接同名赋值
// 未在弹窗展示的字段仍保留定义，保证提交组装与详情回显不报错
const getInitialForm = () => ({
  id: undefined,
  // 基本信息（弹窗展示）
  name: "",
  sex: undefined,
  mobile: "",
  idcard: "",
  email: "",
  // 所在城市/年龄为展示字段；提交时 city→nativePlace、age→birthday（复用后端字段）
  city: "",
  cityId: "",
  age: undefined,
  birthday: "",
  nativePlace: "",
  personalDesc: "",
  // 基本信息（接口字段，暂不在弹窗展示）
  nation: "",
  political: 0,
  maritalStatus: 1,
  workDate: "",
  residentType: undefined,
  residentPlace: "",
  homeAddress: "",
  currentAddress: "",
  contact: "",
  contactMobile: "",
  // 教育信息（弹窗展示）
  education: "",
  graduateSchool: "",
  graduateDay: "",
  // 教育信息（接口字段，暂不在弹窗展示）
  speciality: "",
  specialityCate: "",
  // 入职信息（接口入参为 ID，详情展示用 Name）
  entryDid: null,
  pid: "",
  pidName: "",
  positionId: "",
  positionTitle: "",
  positionRank: "",
  positionRankName: "",
  staffing: "",
  staffingName: "",
  entryTime: "",
});

// 表单数据
const form = reactive(getInitialForm());

// 校验规则：除邮箱、备注外全部必填
const rules = {
  name: [{ required: true, message: "请输入姓名", trigger: "blur" }],
  sex: [{ required: true, message: "请选择性别", trigger: "change" }],
  mobile: [{ required: true, message: "请输入手机号", trigger: "blur" }],
  idcard: [{ required: true, message: "请输入身份证号", trigger: "blur" }],
  city: [{ required: true, message: "请选择所在城市", trigger: "change" }],
  age: [{ required: true, message: "请输入年龄", trigger: "change" }],
  education: [{ required: true, message: "请选择最高学历", trigger: "change" }],
  graduateSchool: [
    { required: true, message: "请输入毕业院校", trigger: "blur" },
  ],
  graduateDay: [{ required: true, message: "请选择毕业年份", trigger: "change" }],
  entryDid: [{ required: true, message: "请选择入职部门", trigger: "change" }],
  positionId: [{ required: true, message: "请选择入职岗位", trigger: "change" }],
};

/** 城市选择变化：保存城市名称与城市ID（省,市,区） */
function handleCityChange(cityName) {
  form.city = cityName || "";
  const val = cityCascaderValue.value;
  form.cityId = val && val.length > 0 ? val.join(",") : "";
}

/**
 * 按城市名称文本（省,市,区，逗号分隔）逐级反查对应的区域 ID 数组。
 * 后端入职表不存 cityId，只存城市名称 nativePlace，编辑回显级联时据此反查。
 * 每级用 getThreeList({pid}) 拉取子级，按 name 精确匹配，匹配不到即停止。
 */
async function resolveCityIdsByNames(cityText) {
  const names = String(cityText || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (names.length === 0) return [];
  const ids = [];
  let pid = 0;
  for (let i = 0; i < names.length; i++) {
    try {
      const res = await getThreeList({ pid });
      const list = res?.data || res?.rows || [];
      const matched = list.find((item) => item.name === names[i]);
      if (!matched) break;
      ids.push(matched.id);
      pid = matched.id;
    } catch (e) {
      break;
    }
  }
  return ids;
}

/** 由出生日期折算年龄 */
function calcAge(birthday) {
  if (!birthday) return undefined;
  const birth = new Date(String(birthday).slice(0, 10));
  if (isNaN(birth.getTime())) return undefined;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const monthDiff = now.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : undefined;
}

/**
 * 身份证号变动时自动折算年龄回填。
 * 二代身份证 18 位：第 7-14 位(下标 6-13)为出生日期 YYYYMMDD。
 * 满 18 位且出生日期合法时，回填 form.age 与 form.birthday；
 * 身份证被清空或位数不足时同步清空，避免残留旧值。
 */
function handleIdcardInput(val) {
  const idcard = String(val || "").trim();
  if (idcard.length !== 18) {
    form.age = undefined;
    form.birthday = "";
    return;
  }
  const birthStr = idcard.slice(6, 14); // YYYYMMDD
  if (!/^\d{8}$/.test(birthStr)) {
    form.age = undefined;
    form.birthday = "";
    return;
  }
  const y = birthStr.slice(0, 4);
  const m = birthStr.slice(4, 6);
  const d = birthStr.slice(6, 8);
  const birthday = `${y}-${m}-${d}`;
  // 校验真实日期（排除 19900230 这类非法日期）
  const birth = new Date(`${y}/${m}/${d}`);
  if (
    isNaN(birth.getTime()) ||
    birth.getFullYear() !== Number(y) ||
    birth.getMonth() + 1 !== Number(m) ||
    birth.getDate() !== Number(d)
  ) {
    form.age = undefined;
    form.birthday = "";
    return;
  }
  const age = calcAge(birthday);
  form.birthday = birthday;
  form.age = age;
  // 回填后清除年龄必填项的校验残留
  if (age !== undefined) nextTick(() => formRef.value?.clearValidate(["age"]));
}

/** 重置表单 */
function resetForm() {
  Object.assign(form, getInitialForm());
  cityCascaderValue.value = [];
  formRef.value?.clearValidate();
}

/**
 * 部门字段回显：表单用 entryDid（新增提交字段），后端详情/列表可能返回 toDid。
 * 优先 entryDid，兼容 toDid，保证详情/审批弹窗能回显入职部门。
 */
function pickEntryDid(data) {
  if (data.entryDid !== undefined && data.entryDid !== null) return data.entryDid;
  if (data.toDid !== undefined && data.toDid !== null) return data.toDid;
  return null;
}

/** 填充表单数据（接口字段名与表单字段名一致，直接同名赋值） */
function setFormData(data) {
  if (!data) return;
  Object.keys(form).forEach((key) => {
    if (data[key] !== undefined && data[key] !== null) {
      form[key] = data[key];
    }
  });
  // 入职部门：表单用 entryDid，兼容后端详情/列表返回的 toDid
  form.entryDid = pickEntryDid(data);
  // 岗位 positionId 已由上方同名遍历赋值；若后端只返回岗位名称，这里按名称反查一次
  if ((form.positionId === "" || form.positionId === null) && data.positionTitle) {
    const matched = postOptions.value.find(
      (item) => item.postName === data.positionTitle
    );
    if (matched) form.positionId = matched.postId || matched.id;
  }
  // 城市：优先用 city，兼容旧数据由 nativePlace 还原；年龄：优先用后端 age，兼容旧数据由 birthday 折算
  form.city = data.city || data.nativePlace || "";
  form.age = data.age !== undefined && data.age !== null ? data.age : calcAge(data.birthday);
  // 城市级联回显（编辑/详情只读态用的是文本，此处主要服务编辑弹窗）
  // 优先用 cityId；后端入职表不存 cityId 时，按城市名称文本逐级反查 ID
  if (data.cityId) {
    const idArray = String(data.cityId).split(",").map(Number);
    cityCascaderValue.value = idArray;
    nextTick(() => {
      cascaderRef.value?.setPendingCityId?.(idArray);
      cascaderRef.value?.handleOpened?.();
    });
  } else if (!props.readonly && form.city) {
    // 只读弹窗用文本展示城市，无需级联；编辑弹窗需按名称反查 ID 才能回显
    resolveCityIdsByNames(form.city).then((idArray) => {
      if (!idArray.length) return;
      cityCascaderValue.value = idArray;
      nextTick(() => {
        cascaderRef.value?.setPendingCityId?.(idArray);
        cascaderRef.value?.handleOpened?.();
      });
    });
  }
  // 回显后清除校验残留，避免详情/审批弹窗打开瞬间出现必填项标红
  nextTick(() => formRef.value?.clearValidate());
}

/** 获取表单数据 */
function getFormData() {
  return { ...form };
}

defineExpose({
  formRef,
  resetForm,
  setFormData,
  getFormData,
  form,
});
</script>

<style scoped>
.form-section-title {
  font-size: 14px;
  font-weight: bold;
  color: #303133;
  margin: 20px 0 15px 0;
  padding-left: 10px;
  border-left: 3px solid #409eff;
}
</style>
