<template>
  <div class="main-content">
    <div class="main">
      <el-tabs v-model="activeName" class="demo-tabs" @tab-click="handleClick">
        <el-tab-pane
          v-for="(tab, index) in tabs"
          :key="index"
          :label="tab.label"
          :name="tab.name"
        />
      </el-tabs>
      <RegularList 
        :send="currentSend"
        :activeTab="activeName"
        ref="regularListRef"
      />
    </div>
  </div>
</template>

<script setup>
import { reactive, ref, computed, watch } from "vue";
import { useRoute } from "vue-router";
import RegularList from "./components/index.vue";

const route = useRoute();
// 消息链接带 id 进入时，默认选中「接收的汇报」tab（接收人收到的汇报单据）
const activeName = ref(route.query.id ? "CustomerIntention" : "CustomerStatus");
watch(
  () => route.query.id,
  (id) => {
    if (id) activeName.value = "CustomerIntention";
  }
);
const regularListRef = ref(null);


const currentSend = computed(() => {
  const currentTab = tabs.find(tab => tab.name === activeName.value);
  return currentTab ? currentTab.send : 1;
});

const tabs = reactive([
  { label: "发送的汇报", name: "CustomerStatus", send: 1 },
  { label: "接收的汇报", name: "CustomerIntention", send: 0 },
]);


function handleClick(tab) {
  console.log(tab.props.name);
}
</script>