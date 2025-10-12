<template>
    <div class="video-player" @click="togglePlay">
        <video
            ref="videoRef"
            class="video-element"
            :src="video.videoUrl"
            :poster="video.coverUrl"
            muted
            playsinline
            webkit-playsinline
            x5-playsinline
            x-webkit-airplay="allow"
            preload="auto"
            loop
        ></video>

        <VideoInfo :video="video" />
    </div>
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from "vue";
import type { VideoItem } from "@/types/video";
import VideoInfo from "./VideoInfo.vue";

interface Props {
    video: VideoItem;
    isActive: boolean;
}

const props = defineProps<Props>();

const videoRef = ref<HTMLVideoElement | null>(null);
const isPlaying = ref(false);

// 切换播放/暂停
const togglePlay = () => {
    if (!videoRef.value) return;

    if (isPlaying.value) {
        videoRef.value.pause();
        isPlaying.value = false;
    } else {
        videoRef.value.play();
        isPlaying.value = true;
    }
};

// 监听 isActive 变化, 自动播放/暂停
watch(
    () => props.isActive,
    async (active) => {
        if (!videoRef.value) return;

        if (active) {
            try {
                videoRef.value.muted = true;
                await videoRef.value.play();
                isPlaying.value = true;
            } catch (error) {
                console.error("Auto play failed:", error);
            }
        } else {
            videoRef.value.pause();
            isPlaying.value = false;
        }
    },
    { immediate: true }
);

/**
 * 组件卸载时清理视频资源
 * 重要: 调用 load() 释放内存
 */
onUnmounted(() => {
    if (videoRef.value) {
        videoRef.value.pause();
        videoRef.value.removeAttribute("src");
        videoRef.value.load(); // 释放视频资源
    }
});
</script>

<style scoped>
.video-player {
    width: 100vw;
    height: 100vh;
    position: absolute;
    background: #000;
    cursor: pointer;
    transition: transform 0.3s ease-out;
}

.video-element {
    width: 100%;
    height: 100%;
    object-fit: cover;
}
</style>
