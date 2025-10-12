/**
 * 视频相关 API
 */
import { request } from './request';
import type { VideoListResponse } from '@/types/video';
import { mockVideos } from '@/mock/videoData';

export interface FetchVideosParams {
    page: number;
    pageSize: number;
}

// 开发环境标识
const isDev = import.meta.env.DEV;

/**
 * Mock 数据生成器
 * 模拟分页加载, 每次返回指定数量的数据
 */
function mockFetchVideos(params: FetchVideosParams): Promise<{ code: number; data: VideoListResponse }> {
    return new Promise((resolve) => {
        // 模拟网络延迟 (500ms)
        setTimeout(() => {
            const { page, pageSize } = params;
            const start = (page - 1) * pageSize;
            const end = start + pageSize;

            // 使用 mockVideos 循环生成数据 (模拟无限列表)
            const totalMockVideos = mockVideos.length;
            const paginatedVideos = [];

            for (let i = start; i < end; i++) {
                const mockIndex = i % totalMockVideos;
                const video = mockVideos[mockIndex];

                // 复制并修改 ID, 避免 key 冲突
                paginatedVideos.push({
                    ...video,
                    id: `${video.id}-${page}-${i}`,
                    title: `${video.title} (第 ${i + 1} 个)`,
                });
            }

            // 模拟有限数据 (最多 50 条), hasMore 控制是否还有下一页
            const hasMore = end < 50;

            resolve({
                code: 0,
                data: {
                    list: paginatedVideos,
                    hasMore,
                },
            });
        }, 500);
    });
}

/**
 * 获取视频列表
 * 开发环境使用 Mock 数据, 生产环境调用真实 API
 */
export async function fetchVideos(params: FetchVideosParams) {
    if (isDev) {
        console.log('[Mock API] 使用 Mock 数据, 参数:', params);
        return mockFetchVideos(params);
    }

    const queryString = new URLSearchParams({
        page: params.page.toString(),
        pageSize: params.pageSize.toString(),
    }).toString();

    return request<VideoListResponse>(`/api/videos?${queryString}`, {
        method: 'GET',
    });
}
