<template>
  <a-card
    :bordered="false"
    title="办公审批"
    :body-style="{ padding: '12px 16px 16px' }"
  >
    <template #extra>
      <span class="total-count">共 {{ total }} 项</span>
    </template>

    <div class="tile-grid">
      <div
        v-for="g in groups"
        :key="g.name"
        class="tile"
        @click="openGroup(g)"
      >
        <el-icon :size="20" :color="g.color">
          <component :is="g.icon" />
        </el-icon>
        <div class="tile-name">{{ g.name }}</div>
      </div>
    </div>

    <el-dialog
      v-model="dialogVisible"
      :title="activeGroup ? activeGroup.name : ''"
      width="400px"
      align-center
      append-to-body
      class="office-approve-dialog"
    >
      <div class="entry-grid">
        <div
          v-for="item in activeGroup ? activeGroup.items : []"
          :key="item.path || item.name"
          class="entry-card"
          @click="handleClick(item)"
        >
          <span class="entry-name">{{ item.name }}</span>
          <el-icon class="entry-arrow"><ArrowRight /></el-icon>
        </div>
      </div>
    </el-dialog>
  </a-card>
</template>

<script>
import { Card, Tag } from "ant-design-vue";
import "ant-design-vue/dist/reset.css";
import { ElMessage } from "element-plus";
import {
  Calendar,
  OfficeBuilding,
  Suitcase,
  Money,
  User,
  ArrowRight,
} from "@element-plus/icons-vue";

export default {
  name: "OfficeApprove",
  components: {
    ACard: Card,
    ATag: Tag,
    Calendar,
    OfficeBuilding,
    Suitcase,
    Money,
    User,
    ArrowRight,
  },
  data() {
    return {
      dialogVisible: false,
      activeGroup: null,
      groups: [
        {
          name: "假勤",
          icon: Calendar,
          color: "#52c41a",
          items: [
            { name: "请假", path: "/personalOffice/leaveMsg" },
            { name: "出差", path: "/personalOffice/officialTrip" },
            { name: "外出", path: "/personalOffice/goOut" },
            { name: "加班", path: "/personalOffice/workOvertime" },
          ],
        },
        {
          name: "行政",
          icon: OfficeBuilding,
          color: "#1677ff",
          items: [
            { name: "用章申请", path: "/administration/seal/apply" },
            { name: "会议室预定", path: "/administration/conference/reservation" },
          ],
        },
        {
          name: "业务",
          icon: Suitcase,
          color: "#722ed1",
          items: [
            { name: "销售合同", path: "/contract/salesContract" },
            { name: "采购合同", path: "/contract/procurementContract" },
          ],
        },
        {
          name: "财务",
          icon: Money,
          color: "#fa8c16",
          items: [
            { name: "报销", path: "/financial/reimbursement" },
            { name: "借支", path: "/financial/cashAdvance" },
            { name: "销项发票", path: "/financial/invoiceMsg" },
            { name: "进项收票", path: "/financial/receiptMsg" },
            { name: "回款", path: "/financial/fundRecoup" },
            { name: "付款", path: "/financial/paymentMsg" },
          ],
        },
        {
          name: "人事",
          icon: User,
          color: "#13c2c2",
          items: [
            // 入职申请没有独立菜单（/personnel/resume 是简历菜单），任何账号点击都提示无权限
            // 二期迭代添加路由后，把 path 填上即可
            { name: "入职", path: "" },
            { name: "离职", path: "/personnel/resignation" },
            { name: "人事调动", path: "/personnel/transfer" },
          ],
        },
      ],
    };
  },
  computed: {
    total() {
      return this.groups.reduce((sum, g) => sum + g.items.length, 0);
    },
  },
  methods: {
    openGroup(g) {
      this.activeGroup = g;
      this.dialogVisible = true;
    },
    handleClick(item) {
      if (!item.path) {
        ElMessage.warning("暂无该模块访问权限");
        this.dialogVisible = false;
        return;
      }
      // 无权限路由不会被注册，只命中兜底路由 → 视为无权限，提示且不跳页
      const resolved = this.$router.resolve(item.path);
      const isNotFound = resolved.matched.every((m) =>
        m.path.includes(":pathMatch")
      );
      if (isNotFound) {
        ElMessage.warning("暂无该模块访问权限");
      } else {
        this.$router.push(item.path);
      }
      this.dialogVisible = false;
    },
  },
};
</script>

<style scoped lang="less">
:deep(.ant-card-head-title) {
  font-size: 16px;
  font-weight: 600;
}

.total-count {
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

.tile-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 6px;
}

.tile {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 12px 0 10px;
  background: var(--el-fill-color-light);
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s;

  &:hover {
    background: var(--el-fill-color);
  }
}

.tile-name {
  margin-top: 6px;
  font-size: 12px;
  color: var(--el-text-color-primary);
}

.entry-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 10px;
}

.entry-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px;
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    border-color: var(--el-color-primary);
    box-shadow: var(--el-box-shadow-light);

    .entry-name,
    .entry-arrow {
      color: var(--el-color-primary);
    }
  }
}

.entry-name {
  font-size: 14px;
  color: var(--el-text-color-primary);
  transition: color 0.2s;
}

.entry-arrow {
  color: var(--el-text-color-secondary);
  transition: color 0.2s;
}
</style>

<style lang="less">
// 弹窗 append-to-body 挂在 body 下，scoped 样式够不到 overlay，需用非 scoped 精准选择器。
// 只影响本弹窗，不改全局（全局 ruoyi.scss 的 margin-top: 6vh !important 对其他弹窗保持原样）。
.el-overlay-dialog:has(> .office-approve-dialog) {
  display: flex;
  align-items: center;
  justify-content: center;
}

.el-dialog.office-approve-dialog {
  margin: auto !important;
}
</style>
