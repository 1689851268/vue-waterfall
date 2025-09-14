<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import WaterfallLayout from "./WaterfallLayout.vue";
import type { WaterfallItem } from "@/types";

// 内部管理的数据
const items = ref<WaterfallItem[]>([]);

// 生成随机高度 (120-350px)
const generateRandomHeight = () => Math.floor(Math.random() * (350 - 120 + 1)) + 120;

// 添加新项目的函数
const addItems = (count: number) => {
    const currentLength = items.value.length;
    for (let i = 1; i <= count; i++) {
        items.value.push({
            id: currentLength + i,
            height: generateRandomHeight(),
            content: `卡片 ${currentLength + i}`,
        });
    }
};

// Loading 状态和 Intersection Observer
const isLoading = ref(false);
const loadingRef = ref<HTMLElement>();
const observer = ref<IntersectionObserver>();

// 自动加载数据
const autoLoadItems = async () => {
    if (isLoading.value) return;

    isLoading.value = true;
    // 模拟网络延迟
    await new Promise((resolve) => setTimeout(resolve, 1000));
    addItems(5);
    isLoading.value = false;

    // 加载完成后检查是否需要继续加载
    await nextTick();
    checkAndContinueLoading();
};

// 检查 loading 元素是否仍然可见, 如果可见则继续加载
const checkAndContinueLoading = () => {
    if (!loadingRef.value || isLoading.value) return;

    const rect = loadingRef.value.getBoundingClientRect();
    const isVisible = rect.top < window.innerHeight && rect.bottom > 0;

    if (isVisible) {
        // 如果仍然可见, 继续加载
        autoLoadItems();
    }
};

// 设置 Intersection Observer
onMounted(() => {
    if (loadingRef.value) {
        observer.value = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    autoLoadItems();
                }
            });
        });

        observer.value.observe(loadingRef.value);
    }
});

// 清理 observer
onUnmounted(() => {
    if (observer.value) {
        observer.value.disconnect();
    }
});
</script>

<template>
    <div class="infinite-waterfall">
        <!-- 使用 WaterfallLayout 组件 -->
        <WaterfallLayout :items="items" />

        <!-- Loading 图标 - 可见时自动触发加载 -->
        <div ref="loadingRef" class="loading-container">
            <div class="loading-spinner">
                <div class="spinner"></div>
                <span class="loading-text">加载中...</span>
            </div>
        </div>
    </div>
</template>

<style scoped>
.infinite-waterfall {
    width: 100%;
}

/* Loading 容器样式 */
.loading-container {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 40px 20px;
    min-height: 80px;
}

.loading-spinner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
}

.spinner {
    width: 32px;
    height: 32px;
    border: 3px solid #f3f3f3;
    border-top: 3px solid #007acc;
    border-radius: 50%;
    animation: spin 1s linear infinite;
}

.loading-text {
    font-size: 14px;
    color: #666;
    font-weight: 500;
}

@keyframes spin {
    0% {
        transform: rotate(0deg);
    }
    100% {
        transform: rotate(360deg);
    }
}
</style>
