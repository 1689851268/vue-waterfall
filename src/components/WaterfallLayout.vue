<script setup lang="ts">
import { ref, watch } from "vue";
import type { WaterfallItem } from "@/types";

interface Props {
    items: WaterfallItem[];
}

const props = defineProps<Props>();

// 左右两列的数据和高度状态
const leftColumn = ref<WaterfallItem[]>([]);
const rightColumn = ref<WaterfallItem[]>([]);
const leftHeight = ref(0);
const rightHeight = ref(0);

// 已处理的项目数量
const processedCount = ref(0);

// 增量更新算法
const updateLayout = () => {
    const newItems = props.items.slice(processedCount.value);

    console.log(`处理新增项目: ${newItems.length} 个, 总项目: ${props.items.length} 个`);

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
    console.log(`左列高度: ${leftHeight.value}, 右列高度: ${rightHeight.value}`);
};

// 监听 props.items 变化, 只处理新增项目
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
