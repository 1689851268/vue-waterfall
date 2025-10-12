/**
 * 视频播放控制 Composable
 */
import { ref, watch, onUnmounted, type Ref } from "vue";
import { VIDEO_CONFIG } from "@/config/video";

export interface VideoPlayerState {
    isPlaying: boolean;
    isMuted: boolean;
    currentTime: number;
    duration: number;
    buffered: number;
    error: Error | null;
}

export function useVideoPlayer(videoRef: Ref<HTMLVideoElement | null>, isVisible: Ref<boolean>) {
    const isPlaying = ref(false);
    const isMuted = ref<boolean>(VIDEO_CONFIG.DEFAULT_MUTED);
    const currentTime = ref(0);
    const duration = ref(0);
    const buffered = ref(0);
    const error = ref<Error | null>(null);

    /**
     * 播放视频
     */
    async function play() {
        if (!videoRef.value) return;

        try {
            await videoRef.value.play();
            isPlaying.value = true;
        } catch (err) {
            console.error("Play failed:", err);
            error.value = err as Error;
        }
    }

    /**
     * 暂停视频
     */
    function pause() {
        if (!videoRef.value) return;

        videoRef.value.pause();
        isPlaying.value = false;
    }

    /**
     * 切换播放/暂停
     */
    function togglePlay() {
        if (isPlaying.value) {
            pause();
        } else {
            play();
        }
    }

    /**
     * 切换静音
     */
    function toggleMute() {
        if (!videoRef.value) return;

        isMuted.value = !isMuted.value;
        videoRef.value.muted = isMuted.value;
    }

    /**
     * 跳转到指定时间
     */
    function seek(time: number) {
        if (!videoRef.value) return;

        videoRef.value.currentTime = time;
    }

    /**
     * 监听视频事件
     */
    function setupVideoListeners(video: HTMLVideoElement) {
        // 时间更新
        const handleTimeUpdate = () => {
            currentTime.value = video.currentTime;
        };

        // 加载元数据
        const handleLoadedMetadata = () => {
            duration.value = video.duration;
        };

        // 缓冲进度
        const handleProgress = () => {
            if (video.buffered.length > 0) {
                buffered.value = video.buffered.end(video.buffered.length - 1);
            }
        };

        // 播放结束
        const handleEnded = () => {
            isPlaying.value = false;
            if (VIDEO_CONFIG.LOOP) {
                video.currentTime = 0;
                play();
            }
        };

        // 错误处理
        const handleError = () => {
            error.value = new Error("Video load failed");
            isPlaying.value = false;
        };

        video.addEventListener("timeupdate", handleTimeUpdate);
        video.addEventListener("loadedmetadata", handleLoadedMetadata);
        video.addEventListener("progress", handleProgress);
        video.addEventListener("ended", handleEnded);
        video.addEventListener("error", handleError);

        // 清理函数
        return () => {
            video.removeEventListener("timeupdate", handleTimeUpdate);
            video.removeEventListener("loadedmetadata", handleLoadedMetadata);
            video.removeEventListener("progress", handleProgress);
            video.removeEventListener("ended", handleEnded);
            video.removeEventListener("error", handleError);
        };
    }

    /**
     * 自动播放处理
     * 当视频进入可视区时自动播放
     */
    watch(isVisible, async (visible) => {
        if (visible && videoRef.value && VIDEO_CONFIG.AUTO_PLAY) {
            try {
                videoRef.value.muted = true;
                await videoRef.value.play();
                isPlaying.value = true;
            } catch (err) {
                console.error("Auto play failed:", err);
            }
        } else if (!visible && isPlaying.value) {
            videoRef.value?.pause();
            isPlaying.value = false;
        }
    });

    /**
     * 监听 videoRef 变化, 设置事件监听
     */
    let cleanup: (() => void) | null = null;
    watch(videoRef, (video) => {
        // 清理旧的监听器
        if (cleanup) {
            cleanup();
        }

        if (video) {
            cleanup = setupVideoListeners(video);
        }
    });

    /**
     * 组件卸载时清理
     */
    onUnmounted(() => {
        if (cleanup) {
            cleanup();
        }

        if (videoRef.value) {
            videoRef.value.pause();
            videoRef.value.src = "";
            videoRef.value.load();
        }
    });

    return {
        isPlaying,
        isMuted,
        currentTime,
        duration,
        buffered,
        error,
        play,
        pause,
        togglePlay,
        toggleMute,
        seek,
    };
}
