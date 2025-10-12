/**
 * 视频预加载工具
 */

// 预加载缓存
const preloadCache = new Map<string, HTMLVideoElement>();

// 最大缓存数量
const MAX_CACHE_SIZE = 5;

/**
 * 预加载视频
 */
export function preloadVideo(url: string): void {
    if (!url || preloadCache.has(url)) {
        return;
    }

    const video = document.createElement("video");
    video.src = url;
    video.preload = "auto";
    video.muted = true;
    video.style.display = "none";

    // 加载第一帧
    video.load();

    preloadCache.set(url, video);

    // 缓存管理: 最多缓存 MAX_CACHE_SIZE 个
    if (preloadCache.size > MAX_CACHE_SIZE) {
        const firstKey = preloadCache.keys().next().value as string;
        const firstVideo = preloadCache.get(firstKey);

        // 清理视频资源
        if (firstVideo) {
            cleanupVideo(firstVideo);
        }

        preloadCache.delete(firstKey);
    }
}

/**
 * 批量预加载视频
 */
export function preloadVideos(urls: string[]): void {
    urls.forEach((url) => preloadVideo(url));
}

/**
 * 获取预加载的视频
 */
export function getPreloadedVideo(url: string): HTMLVideoElement | undefined {
    return preloadCache.get(url);
}

/**
 * 清理指定视频
 */
export function cleanupVideo(video: HTMLVideoElement): void {
    video.pause();
    video.removeAttribute("src");
    video.load();
}

/**
 * 清空所有预加载缓存
 */
export function clearPreloadCache(): void {
    preloadCache.forEach((video) => {
        cleanupVideo(video);
    });
    preloadCache.clear();
}

/**
 * 获取缓存大小
 */
export function getPreloadCacheSize(): number {
    return preloadCache.size;
}
