<script setup lang="ts">
import { ref, watch } from "vue";
import type { WaterfallItem } from "@/utils/type";

interface Props {
    items: WaterfallItem[];
}

const props = defineProps<Props>();

// 双列瀑布流数据和高度状态
const leftColumn = ref<WaterfallItem[]>([]);
const rightColumn = ref<WaterfallItem[]>([]);
const leftHeight = ref(0);
const rightHeight = ref(0);

// 记录已处理的项目数量, 用于增量更新
const processedCount = ref(0);

// 增量更新瀑布流布局, 避免重新计算所有项目
const updateLayout = () => {
    // 只处理新增的项目
    const newItems = props.items.slice(processedCount.value);

    // 使用贪心算法: 总是将新项目放入高度较低的列
    newItems.forEach((item) => {
        if (leftHeight.value <= rightHeight.value) {
            leftColumn.value.push(item);
            leftHeight.value += item.height;
        } else {
            rightColumn.value.push(item);
            rightHeight.value += item.height;
        }
    });

    processedCount.value = props.items.length;
};

// 监听数据变化, 触发增量布局更新
watch(
    () => props.items.length,
    () => {
        updateLayout();
    },
    { immediate: true }
);
</script>

<template>
    <div class="waterfall-container">
        <div class="waterfall-column">
            <div
                v-for="item in leftColumn"
                :key="item.id"
                class="waterfall-item"
                :style="{ height: item.height + 'px' }"
            >
                <div class="item-content">
                    {{ item.content }}
                </div>
            </div>
        </div>

        <div class="waterfall-column">
            <div
                v-for="item in rightColumn"
                :key="item.id"
                class="waterfall-item"
                :style="{ height: item.height + 'px' }"
            >
                <div class="item-content">
                    {{ item.content }}
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.waterfall-container {
    display: flex;
    gap: 16px;
    padding: 16px;
}

.waterfall-column {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 16px;
}

.waterfall-item {
    background: #f5f5f5;
    border-radius: 8px;
    overflow: hidden;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.item-content {
    padding: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    font-size: 14px;
    color: #666;
}
</style>
