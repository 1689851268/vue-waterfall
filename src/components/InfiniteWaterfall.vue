<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick } from "vue";
import WaterfallLayout from "./WaterfallLayout.vue";
import type { WaterfallItem } from "@/utils/type";

// 瀑布流数据源
const items = ref<WaterfallItem[]>([]);

// 生成模拟数据的随机高度 (120-350px)
const generateRandomHeight = () => Math.floor(Math.random() * (350 - 120 + 1)) + 120;

// 批量添加新卡片到数据源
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

// 无限滚动相关状态
const isLoading = ref(false);
const loadingRef = ref<HTMLElement>();
const observer = ref<IntersectionObserver>();

// 模拟异步加载数据
const autoLoadItems = async () => {
    if (isLoading.value) return;

    isLoading.value = true;
    // 模拟网络请求延迟
    await new Promise((resolve) => setTimeout(resolve, 1000));
    addItems(5);
    isLoading.value = false;

    // 等待 DOM 更新后检查是否需要继续加载
    await nextTick();
    checkAndContinueLoading();
};

// 处理加载元素仍可见时的连续加载场景
// 当数据较少时, loading 元素可能在加载完成后仍然可见, 需要继续触发加载
const checkAndContinueLoading = () => {
    if (!loadingRef.value || isLoading.value) return;

    const rect = loadingRef.value.getBoundingClientRect();
    const isVisible = rect.top < window.innerHeight && rect.bottom > 0;

    if (isVisible) {
        autoLoadItems();
    }
};

// 设置 Intersection Observer 监听 loading 元素可见性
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

// 清理资源
onUnmounted(() => {
    if (observer.value) {
        observer.value.disconnect();
    }
});
</script>

<template>
    <div class="infinite-waterfall">
        <!-- 瀑布流布局组件 -->
        <WaterfallLayout :items="items" />

        <!-- 无限滚动触发器 -->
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
