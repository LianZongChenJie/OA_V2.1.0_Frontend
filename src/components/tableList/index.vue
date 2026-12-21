<template>
  <div class="table-pro">
    <SearchBar
      v-if="hasSearchableColumns"
      :columns="searchableColumns"
      :initial-params="searchParams"
      @search="handleSearch"
      @reset="resetSearch"
      @toggle-expand="handleToggleExpand"
    />
    <div
      class="table-container"
      ref="tableContainerRef"
      :style="tableContainerStyle"
    >
      <div class="table-header">
        <div class="table-button-left-box">
          <el-button
            v-for="(btn, index) in toolbarButtons"
            :key="index"
            :type="btn.type || 'primary'"
            :size="btn.size || 'small'"
            :icon="btn.icon"
            :disabled="btn.disabled"
            @click="btn.onClick"
            plain
          >
            {{ btn.label }}
          </el-button>
        </div>
        <div class="table-button-right-box">
          <el-tooltip
            class="box-item"
            effect="dark"
            content="刷新"
            placement="top"
          >
            <el-button
              type="default"
              :icon="RefreshRight"
              :loading="loading"
              circle
              @click="refresh"
            >
            </el-button>
          </el-tooltip>
        </div>
      </div>
      <div class="table-wrapper">
        <el-table
          ref="table"
          class="table-box"
          :data="tableData"
          :row-key="rowKey"
          :row-class-name="rowClassName"
          border
          stripe
          v-loading="loading"
          v-bind="$attrs"
        >
        <!-- 选择列 -->
        <el-table-column
          v-if="showSelection"
          type="selection"
          width="55"
          :selectable="selectable"
        />
        <!-- 数据列 -->
        <el-table-column
          v-for="column in processedColumns"
          :key="column.fieldName"
          :type="column.type"
          :prop="column.type === 'index' ? undefined : column.fieldName"
          :label="column.label"
          :width="column.width"
          :min-width="column.minWidth"
          :fixed="column.fixed"
          :align="column.align || 'left'"
          :sortable="column.sortable"
          :show-overflow-tooltip="showOverflowTooltip"
          :index="column.type === 'index' ? indexMethod : undefined"
        >
          <template v-if="column.type !== 'index'" #default="{ row, $index }">
            <slot
              :name="column.fieldName"
              :row="row"
              :value="row[column.fieldName]"
              :index="$index"
            >
              {{ formatValue(row[column.fieldName], column.format) }}
            </slot>
          </template>
        </el-table-column>

        <!-- 操作列 -->
        <el-table-column
          v-if="showOperationColumn"
          :label="operationColumnConfig.label"
          :width="operationColumnConfig.width"
          :min-width="operationColumnConfig.minWidth"
          :max-width="operationColumnConfig.maxWidth"
          :fixed="operationColumnConfig.fixed"
          :align="operationColumnConfig.align || 'center'"
        >
          <template #default="{ row }">
            <slot
              :name="operationColumnConfig.slotName || 'actions'"
              :row="row"
            >
              <div class="operation-buttons">
                <el-button
                  v-for="(action, index) in operationColumnConfig.actions"
                  :key="index"
                  v-show="action.isShow?.(row) !== false"
                  :type="action.type || 'primary'"
                  :size="action.size || 'small'"
                  :disabled="action.disabled?.(row)"
                  @click="action.onClick(row)"
                >
                  <svg-icon
                    v-if="action.icon"
                    :icon-class="action.icon"
                    class="btn-icon"
                  />
                  <span>{{ action.label }}</span>
                </el-button>
              </div>
            </slot>
          </template>
        </el-table-column>
      </el-table>
      </div>
      <!-- 分页组件 -->
      <div
        v-if="isApiMode && pagination && total > 0"
        class="pagination-container"
      >
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="currentPageSize"
          :page-sizes="pageSizes"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </div>
    </div>
  </div>
</template>

<script></script>

<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  nextTick,
  useSlots,
} from "vue";
import { RefreshRight } from "@element-plus/icons-vue";
import SearchBar from "./SearchBar.vue";

/**
 * 通用表格组件
 * @description 支持自定义列定义、主键配置、操作按钮等
 * @description 支持通过 api 接口获取数据，支持分页
 */

/**
 * 列配置
 * @typedef {Object} TableColumn
 * @property {string} fieldName - 列字段名
 * @property {string} label - 列标题
 * @property {number} [width] - 列宽度
 * @property {number} [minWidth] - 最小宽度
 * @property {'left'|'right'} [fixed] - 固定列
 * @property {'left'|'center'|'right'} [align] - 对齐方式
 * @property {boolean|'custom'} [sortable] - 是否支持排序
 * @property {Function} [format] - 值格式化函数
 * @property {Object} [searchable] - 搜索配置
 */

/**
 * 操作按钮配置
 * @typedef {Object} TableAction
 * @property {string} label - 按钮文字
 * @property {'primary'|'success'|'warning'|'danger'|'info'} [type] - 按钮类型
 * @property {'large'|'default'|'small'} [size] - 按钮尺寸
 * @property {string} [icon] - 图标名称（使用 svg-icon 组件）
 * @property {Function} onClick - 点击事件
 * @property {Function} [disabled] - 是否禁用
 * @property {Function} [isShow] - 是否显示
 */

/**
 * 操作列配置
 * @typedef {Object} OperationColumn
 * @property {TableAction[]} actions - 操作按钮数组
 * @property {string} [label] - 操作列标题
 * @property {number} [width] - 操作列宽度
 * @property {number} [minWidth] - 操作列最小宽度
 * @property {number} [maxWidth] - 操作列最大宽度
 * @property {'left'|'right'} [fixed] - 操作列固定位置
 * @property {'left'|'center'|'right'} [align] - 操作列对齐方式
 * @property {boolean} [show] - 是否显示操作列
 * @property {string} [slotName] - 自定义操作列插槽名称
 */

const emit = defineEmits(['search', 'reset']);

// 接收的属性
const props = defineProps({
  /** 表格数据（本地数据模式）
   * @type {Array}
   */
  data: {
    type: Array,
    default: () => [],
  },
  /** API 接口函数（远程数据模式）
   * @type {Function}
   * @description 接收一个函数，该函数返回 Promise，响应格式为 { rows, total, pageNum, pageSize }
   */
  api: {
    type: Function,
    default: null,
  },
  /** 额外的请求参数
   * @type {Object}
   */
  params: {
    type: Object,
    default: () => ({}),
  },
  /** 是否分页
   * @type {Boolean}
   */
  pagination: {
    type: Boolean,
    default: true,
  },
  /** 每页显示条数
   * @type {Number}
   */
  pageSize: {
    type: Number,
    default: 20,
  },
  /** 当前页码
   * @type {Number}
   */
  pageNum: {
    type: Number,
    default: 1,
  },
  /** 页码配置
   * @type {Array}
   */
  pageSizes: {
    type: Array,
    default: () => [10, 20, 50, 100],
  },
  /** 列配置
   * @type {TableColumn[]}
   */
  columns: {
    type: Array,
    required: true,
    default: () => [],
  },
  /** 行唯一标识字段名
   * @type {string}
   */
  rowKey: {
    type: String,
    default: "id",
  },
  /** 操作列配置
   * @type {OperationColumn}
   */
  operationColumn: {
    type: Object,
    default: () => ({
      actions: [],
      label: "操作",
      show: true,
    }),
  },
  /** 工具栏按钮配置
   * @type {Array}
   * @description 父组件传入的工具栏按钮配置
   */
  toolbarButtons: {
    type: Array,
    default: () => [],
  },
  /** 行过滤函数
   * @type {Function}
   * @description 接收一个 row 参数，返回 true 显示该行，false 隐藏该行
   */
  rowFilter: {
    type: Function,
    default: null,
  },
  /** 是否显示批量选择列
   * @type {Boolean}
   */
  showSelection: {
    type: Boolean,
    default: false,
  },
  /** 行是否可选
   * @type {Function}
   * @description 接收一个 row 参数，返回 true 该行可选，false 不可选
   */
  selectable: {
    type: Function,
    default: () => true,
  },
  /** 行的 className 的回调方法
   * @type {Function}
   * @description 接收一个 row 参数，返回 className 字符串
   */
  rowClassName: {
    type: Function,
    default: null,
  },
  /** 单元格文案超出宽度时是否省略显示并在 hover 时展示全部
   * @type {Boolean}
   * @description 默认开启，所有数据列统一采用超出省略 + hover 展示全文的风格；可传 false 关闭
   */
  showOverflowTooltip: {
    type: Boolean,
    default: true,
  },
});

// 搜索相关逻辑
const searchParams = ref({});
// 搜索栏展开状态
const isSearchExpanded = ref(false);
// 表格容器宽度
const tableContainerWidth = ref(0);
// 表格ref
const table = ref(null);
// 表格容器ref
const tableContainerRef = ref(null);
// ResizeObserver 实例
let resizeObserver = null;

// API 模式相关状态
const loading = ref(false);
const remoteData = ref([]);
const total = ref(0);
const currentPage = ref(props.pageNum);
const currentPageSize = ref(props.pageSize);
let latestFetchId = 0;

// 判断是否为 API 模式
const isApiMode = computed(() => !!props.api);

// 实际展示的表格数据
const tableData = computed(() => {
  let data = [];
  if (isApiMode.value) {
    data = remoteData.value;
  } else {
    data = filteredData.value;
  }

  // 应用行过滤函数
  if (props.rowFilter && typeof props.rowFilter === 'function') {
    data = data.filter(row => props.rowFilter(row));
  }

  return data;
});

// 计算操作列配置
const operationColumnConfig = computed(() => {
  const config = { ...props.operationColumn };

  // 智能处理操作列的 min-width 约束
  if (config.width !== undefined && config.width !== null) {
    const availableWidth = tableContainerWidth.value;
    const calculatedWidth =
      typeof config.width === "string"
        ? calculateColumnWidth(config.width, availableWidth)
        : config.width;

    // 如果设置了 minWidth 且计算出的宽度小于 minWidth，则使用 minWidth
    if (config.minWidth !== undefined && config.minWidth !== null) {
      const minWidth =
        typeof config.minWidth === "string"
          ? calculateColumnWidth(config.minWidth, availableWidth)
          : config.minWidth;

      if (
        calculatedWidth !== undefined &&
        calculatedWidth !== null &&
        minWidth !== undefined &&
        calculatedWidth < minWidth
      ) {
        config.width = minWidth;
      }
    }
  }

  return config;
});

// 是否显示操作列
const slots = useSlots();
const showOperationColumn = computed(() => {
  if (!operationColumnConfig.value.show) return false;
  // 页面提供了自定义操作列插槽时（无论 actions 是否为空），渲染操作列，由插槽内容自行控制
  const slotName = operationColumnConfig.value.slotName || "actions";
  if (slots[slotName]) return true;
  return !!(
    operationColumnConfig.value.actions &&
    operationColumnConfig.value.actions.length > 0
  );
});

// 计算可搜索的列
const searchableColumns = computed(() => {
  return props.columns
    .filter((column) => column.searchable)
    .map((column) => ({
      ...column,                    // 保留原始列的所有属性
      ...column.searchable,          // searchable 配置覆盖同名属性
      fieldName: column.searchable.fieldName || column.fieldName,
    }));
});

/**
 * 计算可用宽度（扣除操作列后的宽度）
 * @returns {number} - 可用于数据列的宽度
 */
const getAvailableWidth = () => {
  let availableWidth = tableContainerWidth.value;
  // 如果有操作列，扣除操作列宽度
  if (showOperationColumn.value && operationColumnConfig.value.width) {
    availableWidth -= operationColumnConfig.value.width;
  }
  return availableWidth;
};

/**
 * 计算列宽，支持百分比转换为像素值
 * @param {number|string} width - 列宽度，可以是数字或百分比字符串（如 "20%"）
 * @param {number} availableWidth - 可用宽度
 * @returns {number|undefined} - 转换后的像素宽度
 */
const calculateColumnWidth = (width, availableWidth) => {
  if (width === undefined || width === null) return undefined;

  // 如果是字符串且以 % 结尾，则按照可用宽度计算
  if (typeof width === "string" && width.endsWith("%")) {
    const percentage = parseFloat(width) / 100;
    return Math.floor(availableWidth * percentage);
  }

  // 否则直接返回原值
  return width;
};

// 计算处理后的列配置
const processedColumns = computed(() => {
  if (props.columns.length === 0) return [];

  // 过滤掉 searchableOnly 的列（只在搜索栏显示，不在表格中显示）
  const displayColumns = props.columns.filter((column) => !column.searchableOnly);

  if (displayColumns.length === 0) return [];

  const availableWidth = getAvailableWidth();

  // 计算所有百分比宽度列的总百分比
  let totalPercentage = 0;
  displayColumns.forEach((column) => {
    if (typeof column.width === "string" && column.width.endsWith("%")) {
      totalPercentage += parseFloat(column.width);
    }
  });

  // 如果总和小于100%，计算剩余百分比
  const remainingPercentage = totalPercentage < 100 ? 100 - totalPercentage : 0;

  // 处理列配置
  return displayColumns.map((column, index) => {
    const isLastColumn = index === displayColumns.length - 1;
    let width = column.width;

    // 如果是最后一列且总百分比小于100%，且该列没有设置固定宽度（数字）
    if (
      isLastColumn &&
      remainingPercentage > 0 &&
      !(typeof column.width === "number")
    ) {
      // 如果最后一列已经有百分比宽度，则加上剩余百分比
      if (typeof column.width === "string" && column.width.endsWith("%")) {
        const currentPercentage = parseFloat(column.width);
        width = `${currentPercentage + remainingPercentage}%`;
      } else if (column.width === undefined || column.width === null) {
        // 如果最后一列没有设置宽度，则直接使用剩余百分比
        width = `${remainingPercentage}%`;
      }
    }

    // 计算最终宽度
    const calculatedWidth = calculateColumnWidth(width, availableWidth);

    // 智能处理 min-width 约束：如果设置了 minWidth 且计算出的宽度小于 minWidth，则使用 minWidth
    let finalWidth = calculatedWidth;
    if (column.minWidth !== undefined && column.minWidth !== null) {
      const minWidth =
        typeof column.minWidth === "string"
          ? calculateColumnWidth(column.minWidth, availableWidth)
          : column.minWidth;

      // 如果有计算出的宽度且小于最小宽度，则使用最小宽度
      if (
        finalWidth !== undefined &&
        finalWidth !== null &&
        minWidth !== undefined &&
        finalWidth < minWidth
      ) {
        finalWidth = minWidth;
      }
    }

    return {
      ...column,
      width: finalWidth,
    };
  });
});

// 检查是否有可搜索的列
const hasSearchableColumns = computed(() => {
  return searchableColumns.value.length > 0;
});

// 处理搜索栏展开/收起
const handleToggleExpand = (expanded) => {
  isSearchExpanded.value = expanded;
};

// 获取远程数据
const fetchRemoteData = async () => {
  if (!props.api) return;

  const currentFetchId = ++latestFetchId;
  loading.value = true;
  try {
    const params = {
      pageNum: currentPage.value,
      pageSize: currentPageSize.value,
      ...props.params,
      ...searchParams.value,
    };

    const res = await props.api(params);
    if (currentFetchId !== latestFetchId) return;

    // 处理返回数据
    if (res.code === 200 && res.success) {
      remoteData.value = res.rows || [];
      total.value = res.total || 0;
    } else {
      remoteData.value = [];
      total.value = 0;
    }
  } catch (error) {
    if (currentFetchId !== latestFetchId) return;
    console.error("表格数据请求失败:", error);
    remoteData.value = [];
    total.value = 0;
  } finally {
    if (currentFetchId === latestFetchId) {
      loading.value = false;
    }
  }
};

// 分页大小改变
const handleSizeChange = (size) => {
  currentPageSize.value = size;
  currentPage.value = 1;
  fetchRemoteData();
};

// 页码改变
const handleCurrentChange = (page) => {
  currentPage.value = page;
  fetchRemoteData();
};

// 刷新数据（供外部调用）
const refresh = () => {
  if (isApiMode.value) {
    fetchRemoteData();
  }
};

// 获取选中的行
const getSelectedRows = () => {
  if (table.value) {
    return table.value.getSelectionRows();
  }
  return [];
};

// 清除选择
const clearSelection = () => {
  if (table.value) {
    table.value.clearSelection();
  }
};

// 获取查询参数
const getQueryParams = () => {
  return {
    pageNum: currentPage.value,
    pageSize: currentPageSize.value,
    ...props.params,
    ...searchParams.value,
  };
};

// 暴露方法给父组件
defineExpose({
  refresh,
  loading,
  getSelectedRows,
  clearSelection,
  getQueryParams,
});

// 计算搜索条件的行数（每行4列）
const searchRowsCount = computed(() => {
  if (!hasSearchableColumns.value) return 0;
  return Math.ceil(searchableColumns.value.length / 4);
});

// 计算 table-container 的动态高度
const tableContainerStyle = computed(() => {
  if (hasSearchableColumns.value) {
    // 如果搜索栏未展开，默认按1行计算
    const effectiveRows = isSearchExpanded.value ? searchRowsCount.value : 1;
    const offsetHeight = effectiveRows * 80 + 40;
    return {
      height: `calc(100% - ${offsetHeight}px)`,
    };
  } else {
    return {
      height: `100%`,
    };
  }
});

// 过滤后的数据
const filteredData = computed(() => {
  if (!hasSearchableColumns.value) return props.data;

  return props.data.filter((item) => {
    return searchableColumns.value.every((column) => {
      const searchValue = searchParams.value[column.fieldName];
      if (!searchValue) return true;

      const itemValue = item[column.fieldName];
      // 根据不同类型进行搜索
      switch (column.type) {
        case "select":
          return itemValue === searchValue;
        case "date": {
          const dateStr = new Date(itemValue).toISOString().slice(0, 10);
          const searchDateStr = new Date(searchValue)
            .toISOString()
            .slice(0, 10);
          return dateStr === searchDateStr;
        }
        case "daterange": {
          const [start, end] = searchValue;
          const itemTimestamp = new Date(itemValue).getTime();
          return (
            itemTimestamp >= new Date(start).getTime() &&
            itemTimestamp <= new Date(end).getTime()
          );
        }
        case "number":
          if (column["numberRange"]) {
            const [min, max] = searchValue;
            return itemValue >= min && itemValue <= max;
          }
          return itemValue === searchValue;
        default: // input
          return String(itemValue)
            .toLowerCase()
            .includes(String(searchValue).toLowerCase());
      }
    });
  });
});

// 处理搜索
const handleSearch = (params) => {
  const processedParams = { ...params };
  
  // 处理 searchKey 配置，将日期范围/cascader数组拆分为独立字段
  searchableColumns.value.forEach((column) => {
    const fieldValue = params[column.fieldName];
    
    // 按索引拆分为独立字段
    if (column.searchKey && Array.isArray(column.searchKey)) {
      if (
        fieldValue &&
        Array.isArray(fieldValue) &&
        fieldValue.length > 0 &&
        fieldValue.length <= column.searchKey.length
      ) {
        column.searchKey.forEach((key, index) => {
          if (index < fieldValue.length) {
            processedParams[key] = fieldValue[index];
          }
        });
        // 删除原始字段
        delete processedParams[column.fieldName];
      }
    }
    
    // 额外生成逗号拼接的字符串参数
    if (column.searchKeyStr && Array.isArray(fieldValue) && fieldValue.length > 0) {
      processedParams[column.searchKeyStr] = fieldValue.join(",");
    }
  });
  
  searchParams.value = processedParams;
  emit('search', processedParams);
  if (isApiMode.value) {
    currentPage.value = 1;
    fetchRemoteData();
  }
  // 本地模式的搜索逻辑已在 computed 中实现
};

// 重置搜索
const resetSearch = () => {
  searchParams.value = {};
  emit('reset', {});
  if (isApiMode.value) {
    currentPage.value = 1;
    fetchRemoteData();
  }
};

/**
 * 序号列索引方法：从 1 开始，翻页后按页码递增
 * @param {number} index - 当前页内的行索引（从 0 开始）
 */
const indexMethod = (index) => {
  return (currentPage.value - 1) * currentPageSize.value + index + 1;
};

/**
 * 格式化单元格值
 */
const formatValue = (value, format) => {
  if (!format) {
    return value ?? "-";
  }
  return format(value, {});
};

// 监听 params 变化，重新请求数据
watch(
  () => props.params,
  () => {
    if (isApiMode.value) {
      currentPage.value = 1;
      fetchRemoteData();
    }
  },
  { deep: true },
);

// 初始化 ResizeObserver
const initResizeObserver = () => {
  // 清理已有的 observer
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }

  const tableContainer = tableContainerRef.value;
  if (tableContainer) {
    const updateWidth = () => {
      tableContainerWidth.value = tableContainer.offsetWidth;
    };

    updateWidth();

    // 使用 ResizeObserver 监听容器尺寸变化
    resizeObserver = new ResizeObserver(() => {
      updateWidth();
    });
    resizeObserver.observe(tableContainer);
  }
};

// 组件挂载时加载数据
onMounted(() => {
  if (isApiMode.value) {
    fetchRemoteData();
  }

  // 监听表格容器宽度变化
  nextTick(() => {
    initResizeObserver();
  });
});

// 组件卸载时清理 ResizeObserver
onBeforeUnmount(() => {
  if (resizeObserver) {
    resizeObserver.disconnect();
    resizeObserver = null;
  }
});
</script>

<style scoped>
.operation-buttons {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 3px;
  gap: 10px;
  flex-wrap: wrap;
  max-width: 100%;
}
.operation-buttons > .el-button {
  flex: 0 0 auto;
}

.btn-icon {
  margin-right: 4px;
  vertical-align: -2px;
}

:deep(.el-button + .el-button) {
  margin-left: 0px;
}
.table-pro {
  height: 100%;
}
.table-container {
  background-color: #fff;
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.table-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
}
.table-button-left-box {
  display: flex;
  gap: 8px;
}
.table-button-right-box {
  display: flex;
  gap: 8px;
}
.pagination-container {
  padding: 16px;
  display: flex;
  justify-content: flex-end;
  background-color: #fff;
}
.table-wrapper {
  flex: 1;
  overflow: auto;
  min-height: 0;
}

:deep(.table-box) {
  height: 100%;
}
</style>
