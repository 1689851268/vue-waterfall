/**
 * 视频相关配置常量
 */
export const VIDEO_CONFIG = {
    // 虚拟列表配置
    RENDER_BUFFER: 2, // 前后各渲染 2 个

    // 滑动配置
    SWIPE_THRESHOLD: 0.3, // 滑动阈值
    VELOCITY_THRESHOLD: 0.5, // 速度阈值 (px/ms)
    ANIMATION_DURATION: 300, // 动画时长 (ms)

    // 数据加载配置
    PAGE_SIZE: 10, // 每页数量
    PRELOAD_THRESHOLD: 3, // 剩余 3 条时预加载
    INITIAL_LOAD_COUNT: 5, // 首次加载数量

    // 视频播放配置
    AUTO_PLAY: true, // 自动播放
    DEFAULT_MUTED: true, // 默认静音
    LOOP: true, // 循环播放
} as const;
