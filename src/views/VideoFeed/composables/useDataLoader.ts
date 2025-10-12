/**
 * 数据加载管理 Composable
 */
import { ref } from 'vue';
import { fetchVideos } from '@/api/video';
import { VIDEO_CONFIG } from '@/config/video';
import type { VideoItem } from '@/types/video';

export interface DataLoaderState {
    page: number;
    pageSize: number;
    isLoading: boolean;
    hasMore: boolean;
    error: Error | null;
}

export function useDataLoader() {
    const videos = ref<VideoItem[]>([]);
    const page = ref(1);
    const pageSize = ref(VIDEO_CONFIG.PAGE_SIZE);
    const isLoading = ref(false);
    const hasMore = ref(true);
    const error = ref<Error | null>(null);

    /**
     * 加载视频数据
     */
    async function loadVideos(isFirstLoad = false) {
        if (isLoading.value || (!hasMore.value && !isFirstLoad)) {
            return;
        }

        isLoading.value = true;
        error.value = null;

        try {
            const response = await fetchVideos({
                page: page.value,
                pageSize: pageSize.value,
            });

            if (response.code === 0) {
                const newVideos = response.data.list;
                videos.value.push(...newVideos);
                hasMore.value = response.data.hasMore;
                page.value += 1;
            }
        } catch (err) {
            error.value = err as Error;
            console.error('Failed to load videos:', err);
        } finally {
            isLoading.value = false;
        }
    }

    /**
     * 重试加载
     */
    function retry() {
        error.value = null;
        // 重试时页码不增加
        page.value = Math.max(1, page.value - 1);
        loadVideos();
    }

    /**
     * 重置状态
     */
    function reset() {
        videos.value = [];
        page.value = 1;
        hasMore.value = true;
        error.value = null;
        isLoading.value = false;
    }

    return {
        videos,
        page,
        pageSize,
        isLoading,
        hasMore,
        error,
        loadVideos,
        retry,
        reset,
    };
}
