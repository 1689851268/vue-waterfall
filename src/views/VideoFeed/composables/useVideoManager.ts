/**
 * 虚拟列表管理 Composable
 * 职责: 管理视频索引和渲染范围, 不涉及业务逻辑
 */
import { ref, computed, type Ref } from 'vue';
import { VIDEO_CONFIG } from '@/config/video';
import type { VideoItem } from '@/types/video';

export interface VideoManagerState {
    currentIndex: number;
    videos: VideoItem[];
    renderRange: [number, number];
    isLoading: boolean;
    hasMore: boolean;
}

export interface VideoWithIndex extends VideoItem {
    absoluteIndex: number;
}

export function useVideoManager(videos: Ref<VideoItem[]>) {
    const currentIndex = ref(0);

    /**
     * 计算需要渲染的视频范围
     * 只渲染当前视频前后各 RENDER_BUFFER 个 (共 5 个)
     */
    const renderRange = computed<[number, number]>(() => {
        const start = Math.max(0, currentIndex.value - VIDEO_CONFIG.RENDER_BUFFER);
        const end = Math.min(videos.value.length - 1, currentIndex.value + VIDEO_CONFIG.RENDER_BUFFER);
        return [start, end];
    });

    /**
     * 需要渲染的视频列表
     */
    const visibleVideos = computed<VideoWithIndex[]>(() => {
        const [start, end] = renderRange.value;
        return videos.value.slice(start, end + 1).map((video, index) => ({
            ...video,
            absoluteIndex: start + index, // 在完整列表中的索引
        }));
    });

    /**
     * 切换到下一个视频
     */
    function next() {
        if (currentIndex.value < videos.value.length - 1) {
            currentIndex.value += 1;
        }
    }

    /**
     * 切换到上一个视频
     */
    function prev() {
        if (currentIndex.value > 0) {
            currentIndex.value -= 1;
        }
    }

    /**
     * 跳转到指定视频
     */
    function goTo(index: number) {
        if (index >= 0 && index < videos.value.length) {
            currentIndex.value = index;
        }
    }

    return {
        currentIndex,
        renderRange,
        visibleVideos,
        next,
        prev,
        goTo,
    };
}
