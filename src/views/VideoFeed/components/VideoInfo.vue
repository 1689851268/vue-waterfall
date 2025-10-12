<template>
    <div class="video-info" @click.stop>
        <div class="author-info">
            <img :src="video.author.avatar" :alt="video.author.nickname" class="avatar" />
            <span class="nickname">{{ video.author.nickname }}</span>
        </div>

        <div class="video-title">{{ video.title }}</div>
        <div class="video-desc">{{ video.description }}</div>

        <div class="stats">
            <div class="stat-item">
                <span class="icon">❤</span>
                <span class="count">{{ formatCount(video.stats.likes) }}</span>
            </div>
            <div class="stat-item">
                <span class="icon">💬</span>
                <span class="count">{{ formatCount(video.stats.comments) }}</span>
            </div>
            <div class="stat-item">
                <span class="icon">🔗</span>
                <span class="count">{{ formatCount(video.stats.shares) }}</span>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import type { VideoItem } from "@/types/video";

interface Props {
    video: VideoItem;
}

defineProps<Props>();

// 格式化数字 (简化版, 大于 10000 显示 w)
const formatCount = (count: number): string => {
    if (count >= 10000) {
        return (count / 10000).toFixed(1) + "w";
    }
    return count.toString();
};
</script>

<style scoped>
.video-info {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 20px;
    color: white;
    background: linear-gradient(to top, rgba(0, 0, 0, 0.6), transparent);
    pointer-events: auto;
}

.author-info {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
}

.avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
}

.nickname {
    font-size: 16px;
    font-weight: 600;
}

.video-title {
    font-size: 18px;
    font-weight: 700;
    margin-bottom: 8px;
}

.video-desc {
    font-size: 14px;
    opacity: 0.9;
    margin-bottom: 16px;
}

.stats {
    display: flex;
    gap: 24px;
}

.stat-item {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
}

.icon {
    font-size: 18px;
}

.count {
    font-weight: 600;
}
</style>
