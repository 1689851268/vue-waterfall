<template>
    <div ref="containerRef" class="video-feed">
        <!-- 虚拟列表: 只渲染可见范围内的视频 -->
        <VideoPlayer
            v-for="video in visibleVideos"
            :key="video.id"
            :video="video"
            :is-active="video.absoluteIndex === currentIndex"
            :style="{ transform: `translateY(${video.absoluteIndex * 100}vh)` }"
        />

        <!-- 加载状态 -->
        <div v-if="isLoading" class="loading-indicator">
            <div class="loading-spinner"></div>
            <p>加载中...</p>
        </div>

        <!-- 错误提示 -->
        <div v-if="error" class="error-message">
            <p>{{ error.message }}</p>
            <button @click="retry">重试</button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from "vue";
import VideoPlayer from "./components/VideoPlayer.vue";
import { useDataLoader } from "./composables/useDataLoader";
import { useVideoManager } from "./composables/useVideoManager";
import { useSwipe } from "./composables/useSwipe";
import { preloadVideo } from "@/utils/videoPreload";
import { VIDEO_CONFIG } from "@/config/video";

// 容器引用
const containerRef = ref<HTMLElement | null>(null);

// 数据加载管理
const { videos, isLoading, error, loadVideos, retry } = useDataLoader();

// 虚拟列表管理
const { currentIndex, visibleVideos, next, prev } = useVideoManager(videos);

// 滑动手势处理
useSwipe(containerRef, {
    onNext: next,
    onPrev: prev,
});

/**
 * 统一管理 currentIndex 变化的副作用
 * 职责:
 * 1. 视频预加载 - 预加载前后视频, 提升播放体验
 * 2. 分页加载 - 接近列表末尾时自动加载下一页
 */
watch(currentIndex, (newIndex) => {
    // 1. 视频预加载: 预加载当前视频的前后视频
    const preloadIndexes = [newIndex - 1, newIndex + 1];
    preloadIndexes.forEach((index) => {
        if (index >= 0 && index < videos.value.length) {
            preloadVideo(videos.value[index].videoUrl);
        }
    });

    // 2. 分页加载: 滑动到倒数第 PRELOAD_THRESHOLD 条时触发加载
    if (
        newIndex >= videos.value.length - VIDEO_CONFIG.PRELOAD_THRESHOLD &&
        !isLoading.value &&
        !error.value
    ) {
        loadVideos();
    }
});

// 初始化加载数据
onMounted(() => {
    loadVideos(true);
});
</script>

<style scoped>
.video-feed {
    width: 100vw;
    height: 100vh;
    overflow: hidden;
    position: relative;
    background: #000;
    touch-action: pan-y;
}

/* 加载指示器 */
.loading-indicator {
    position: fixed;
    bottom: 20px;
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    color: #fff;
    background: rgba(0, 0, 0, 0.6);
    padding: 12px 24px;
    border-radius: 8px;
    z-index: 100;
}

.loading-spinner {
    width: 24px;
    height: 24px;
    border: 3px solid rgba(255, 255, 255, 0.3);
    border-top-color: #fff;
    border-radius: 50%;
    animation: spin 0.8s linear infinite;
}

@keyframes spin {
    to {
        transform: rotate(360deg);
    }
}

.loading-indicator p {
    margin: 0;
    font-size: 14px;
}

/* 错误提示 */
.error-message {
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background: rgba(0, 0, 0, 0.8);
    color: #fff;
    padding: 24px;
    border-radius: 8px;
    text-align: center;
    z-index: 100;
}

.error-message p {
    margin: 0 0 16px 0;
    font-size: 14px;
}

.error-message button {
    background: #fff;
    color: #000;
    border: none;
    padding: 8px 24px;
    border-radius: 4px;
    font-size: 14px;
    cursor: pointer;
}

.error-message button:active {
    opacity: 0.8;
}
</style>
