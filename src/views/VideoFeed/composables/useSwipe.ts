/**
 * 滑动手势处理 Composable
 */
import { ref, onMounted, onUnmounted, type Ref } from 'vue';
import { VIDEO_CONFIG } from '@/config/video';

export interface SwipeState {
    startY: number;
    currentY: number;
    startTime: number;
    translateY: number;
    isSwiping: boolean;
    isAnimating: boolean;
}

export interface SwipeEmits {
    onNext: () => void;
    onPrev: () => void;
}

export function useSwipe(
    elementRef: Ref<HTMLElement | null>,
    emits: SwipeEmits
) {
    const startY = ref(0);
    const currentY = ref(0);
    const startTime = ref(0);
    const translateY = ref(0);
    const isSwiping = ref(false);
    const isAnimating = ref(false);
    let rafId: number | null = null;

    /**
     * 检查是否需要切换视频
     */
    function checkSwipe(): boolean {
        const distance = Math.abs(currentY.value - startY.value);
        const duration = Date.now() - startTime.value;
        const velocity = distance / duration;

        const screenHeight = window.innerHeight;

        // 条件 1: 滑动距离超过阈值
        const isDistanceEnough = distance > screenHeight * VIDEO_CONFIG.SWIPE_THRESHOLD;

        // 条件 2: 滑动速度快
        const isVelocityEnough = velocity > VIDEO_CONFIG.VELOCITY_THRESHOLD;

        return isDistanceEnough || isVelocityEnough;
    }

    /**
     * 切换视频
     */
    function switchVideo(direction: 'up' | 'down') {
        isAnimating.value = true;

        const targetY = direction === 'up' ? -window.innerHeight : window.innerHeight;

        // 使用 CSS transition 执行动画
        translateY.value = targetY;

        // 动画结束后更新索引
        setTimeout(() => {
            if (direction === 'up') {
                emits.onNext();
            } else {
                emits.onPrev();
            }

            // 重置状态
            translateY.value = 0;
            isAnimating.value = false;
        }, VIDEO_CONFIG.ANIMATION_DURATION);
    }

    /**
     * 触摸开始
     */
    function handleTouchStart(e: TouchEvent) {
        if (isAnimating.value) return;

        startY.value = e.touches[0].clientY;
        startTime.value = Date.now();
        isSwiping.value = true;
    }

    /**
     * 触摸移动
     * 使用 RAF 优化性能, 避免频繁触发重绘
     */
    function handleTouchMove(e: TouchEvent) {
        if (!isSwiping.value || isAnimating.value) return;

        currentY.value = e.touches[0].clientY;

        // 取消之前的 RAF
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
        }

        // 使用 RAF 优化更新
        rafId = requestAnimationFrame(() => {
            const deltaY = currentY.value - startY.value;
            // 实时更新容器位置 (添加阻尼效果)
            translateY.value = deltaY * 0.8;
        });

        // 阻止默认滚动行为
        e.preventDefault();
    }

    /**
     * 触摸结束
     */
    function handleTouchEnd() {
        if (!isSwiping.value) return;

        const shouldSwitch = checkSwipe();

        if (shouldSwitch) {
            const direction = currentY.value > startY.value ? 'down' : 'up';
            switchVideo(direction);
        } else {
            // 回弹动画
            translateY.value = 0;
        }

        isSwiping.value = false;
    }

    /**
     * 设置触摸事件监听
     */
    function setupTouchListeners(element: HTMLElement) {
        element.addEventListener('touchstart', handleTouchStart, { passive: true });
        element.addEventListener('touchmove', handleTouchMove, { passive: false });
        element.addEventListener('touchend', handleTouchEnd);
    }

    /**
     * 移除触摸事件监听
     */
    function removeTouchListeners(element: HTMLElement) {
        element.removeEventListener('touchstart', handleTouchStart);
        element.removeEventListener('touchmove', handleTouchMove);
        element.removeEventListener('touchend', handleTouchEnd);
    }

    onMounted(() => {
        if (elementRef.value) {
            setupTouchListeners(elementRef.value);
        }
    });

    onUnmounted(() => {
        // 清理 RAF
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
        }

        if (elementRef.value) {
            removeTouchListeners(elementRef.value);
        }
    });

    return {
        startY,
        currentY,
        startTime,
        translateY,
        isSwiping,
        isAnimating,
    };
}
