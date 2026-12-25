<template>
  <div class="main-content">
    <div class="main">
      <NoInvoice :type="1" label="无发票的付款"></NoInvoice>
    </div>
  </div>
</template>
<script setup>
import NoInvoice from "./components/noInvoice/index.vue";
</script>
<style lang="less" scoped>
.main {
  width: 100%;
  height: 100%;
}
</style>
