# 短视频无限流技术方案

## 一、技术架构设计

### 1.1 整体架构

```
┌─────────────────────────────────────────────┐
│           VideoFeedPage (页面容器)            │
│  - 管理全局状态                                │
│  - 协调各模块交互                              │
└─────────────────┬───────────────────────────┘
                  │
     ┌────────────┼────────────┐
     │            │            │
┌────▼────┐  ┌───▼────┐  ┌───▼─────┐
│ Video   │  │ Swipe  │  │ Data    │
│ Player  │  │ Handler│  │ Manager │
│ 视频播放 │  │ 滑动交互│  │ 数据管理 │
└─────────┘  └────────┘  └─────────┘
```

### 1.2 技术栈

-   **核心框架**: Vue 3.5+ (Composition API + `<script setup>`)
-   **语言**: TypeScript 5.8+
-   **构建工具**: Vite 7.1+
-   **样式方案**: CSS Modules + PostCSS (px2viewport)
-   **HTTP 请求**: 原生 Fetch API
-   **测试框架**: Vitest + @testing-library/vue
-   **包管理工具**: pnpm

### 1.3 目录结构设计

```
src/
├── views/
│   └── VideoFeed/
│       ├── index.vue              # 主页面
│       ├── components/
│       │   ├── VideoPlayer.vue    # 视频播放器组件
│       │   ├── VideoInfo.vue      # 视频信息浮层
│       │   ├── VideoControls.vue  # 播放控制 (进度条等)
│       │   └── LoadingState.vue   # 加载状态组件
│       └── composables/
│           ├── useSwipe.ts        # 滑动手势处理
│           ├── useVideoManager.ts # 虚拟列表管理
│           ├── useVideoPlayer.ts  # 视频播放控制
│           └── useDataLoader.ts   # 数据加载逻辑
├── api/
│   ├── video.ts                   # 视频接口封装
│   └── request.ts                 # Fetch 封装
├── types/
│   └── video.ts                   # 视频相关类型定义
├── utils/
│   ├── dom.ts                     # DOM 操作工具
│   └── format.ts                  # 格式化工具
└── config/
    └── video.ts                   # 视频相关配置常量
```

---

## 二、核心模块设计

### 2.1 虚拟列表管理 (useVideoManager)

#### 2.1.1 核心职责

-   维护当前视频索引
-   计算需要渲染的视频范围 (currentIndex ± 2)
-   管理视频数据缓存
-   触发预加载和分页加载

#### 2.1.2 数据结构

```typescript
interface VideoManagerState {
    currentIndex: number; // 当前播放视频索引
    videos: VideoItem[]; // 已加载的所有视频数据
    renderRange: [number, number]; // 需要渲染的索引范围 [start, end]
    isLoading: boolean; // 是否正在加载
    hasMore: boolean; // 是否还有更多数据
}
```

#### 2.1.3 关键逻辑

**渲染范围计算**

```typescript
// 只渲染当前视频前后各 2 个 (共 5 个)
const renderRange = computed(() => {
    const start = Math.max(0, currentIndex.value - 2);
    const end = Math.min(videos.value.length - 1, currentIndex.value + 2);
    return [start, end];
});

// 需要渲染的视频列表
const visibleVideos = computed(() => {
    const [start, end] = renderRange.value;
    return videos.value.slice(start, end + 1).map((video, index) => ({
        ...video,
        absoluteIndex: start + index, // 在完整列表中的索引
    }));
});
```

**预加载触发**

```typescript
// 监听索引变化, 触发预加载
watch(currentIndex, (newIndex) => {
    // 滑动到倒数第 3 条时, 请求下一页
    if (newIndex >= videos.value.length - 3 && hasMore.value && !isLoading.value) {
        loadMoreVideos();
    }
});
```

### 2.2 滑动手势处理 (useSwipe)

#### 2.2.1 核心职责

-   监听触摸事件 (touchstart/touchmove/touchend)
-   计算滑动距离和速度
-   判断是否触发切换 (基于距离或速度)
-   执行切换动画

#### 2.2.2 数据结构

```typescript
interface SwipeState {
    startY: number; // 触摸起始 Y 坐标
    currentY: number; // 当前触摸 Y 坐标
    startTime: number; // 触摸起始时间
    translateY: number; // 容器偏移量
    isSwiping: boolean; // 是否正在滑动
    isAnimating: boolean; // 是否正在执行动画
}
```

#### 2.2.3 关键逻辑

**滑动阈值判断**

```typescript
const SWIPE_THRESHOLD = 0.3; // 滑动阈值 (屏幕高度的 30%)
const VELOCITY_THRESHOLD = 0.5; // 速度阈值 (px/ms)

function checkSwipe() {
    const distance = Math.abs(currentY - startY);
    const duration = Date.now() - startTime;
    const velocity = distance / duration;

    const screenHeight = window.innerHeight;

    // 条件 1: 滑动距离超过阈值
    const isDistanceEnough = distance > screenHeight * SWIPE_THRESHOLD;

    // 条件 2: 滑动速度快
    const isVelocityEnough = velocity > VELOCITY_THRESHOLD;

    return isDistanceEnough || isVelocityEnough;
}
```

**切换动画实现**

```typescript
function switchVideo(direction: "up" | "down") {
    isAnimating.value = true;

    const targetY = direction === "up" ? -window.innerHeight : window.innerHeight;

    // 使用 CSS transition 执行动画
    translateY.value = targetY;

    // 动画结束后更新索引
    setTimeout(() => {
        if (direction === "up") {
            emit("next");
        } else {
            emit("prev");
        }

        // 重置状态
        translateY.value = 0;
        isAnimating.value = false;
    }, 300);
}
```

### 2.3 视频播放控制 (useVideoPlayer)

#### 2.3.1 核心职责

-   管理视频播放/暂停状态
-   监听视频播放进度
-   处理视频自动播放
-   处理静音切换

#### 2.3.2 数据结构

```typescript
interface VideoPlayerState {
    isPlaying: boolean; // 是否正在播放
    isMuted: boolean; // 是否静音
    currentTime: number; // 当前播放时间
    duration: number; // 视频总时长
    buffered: number; // 已缓冲进度
    error: Error | null; // 错误信息
}
```

#### 2.3.3 关键逻辑

**自动播放处理**

```typescript
// 当视频进入可视区时自动播放
watch(isVisible, async (visible) => {
    if (visible && videoRef.value) {
        try {
            videoRef.value.muted = true;
            await videoRef.value.play();
            isPlaying.value = true;
        } catch (error) {
            console.error("Auto play failed:", error);
        }
    } else if (!visible && isPlaying.value) {
        videoRef.value?.pause();
        isPlaying.value = false;
    }
});
```

### 2.4 数据加载管理 (useDataLoader)

#### 2.4.1 核心职责

-   封装视频列表 API 请求
-   管理分页状态
-   处理加载错误和重试
-   数据缓存管理

#### 2.4.2 数据结构

```typescript
interface DataLoaderState {
    page: number; // 当前页码
    pageSize: number; // 每页数量
    isLoading: boolean; // 是否正在加载
    hasMore: boolean; // 是否还有更多
    error: Error | null; // 错误信息
}
```

#### 2.4.3 关键逻辑

**分页加载**

```typescript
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
    } finally {
        isLoading.value = false;
    }
}
```

**重试机制**

```typescript
function retry() {
    error.value = null;
    // 重试时页码不增加
    page.value = Math.max(1, page.value - 1);
    loadVideos();
}
```

---

## 三、数据流设计

### 3.1 组件层级和数据流

```
VideoFeedPage (根组件)
├─ state: currentIndex, videos, isLoading
├─ composables: useVideoManager, useDataLoader
│
├─ VideoPlayer (循环渲染)
│  ├─ props: video, isActive
│  ├─ composables: useVideoPlayer, useSwipe
│  │
│  ├─ VideoControls
│  │  └─ props: currentTime, duration, isPlaying
│  │
│  └─ VideoInfo
│     └─ props: title, author, stats
│
└─ LoadingState
   └─ props: isLoading, error
```

### 3.2 事件流

```
用户触摸滑动
    ↓
useSwipe 计算滑动距离/速度
    ↓
判断是否触发切换
    ↓
emit('next' | 'prev')
    ↓
VideoFeedPage 更新 currentIndex
    ↓
useVideoManager 计算新的 renderRange
    ↓
触发 DOM 更新 (移除旧视频, 渲染新视频)
    ↓
useVideoPlayer 自动播放当前视频
    ↓
useDataLoader 检查是否需要加载下一页
```

### 3.3 状态管理

**全局配置 (config/video.ts)**

```typescript
export const VIDEO_CONFIG = {
    // 虚拟列表配置
    RENDER_BUFFER: 2, // 前后各渲染 2 个

    // 滑动配置
    SWIPE_THRESHOLD: 0.3, // 滑动阈值
    VELOCITY_THRESHOLD: 0.5, // 速度阈值
    ANIMATION_DURATION: 300, // 动画时长 (ms)

    // 数据加载配置
    PAGE_SIZE: 10, // 每页数量
    PRELOAD_THRESHOLD: 3, // 剩余 3 条时预加载
    INITIAL_LOAD_COUNT: 5, // 首次加载数量

    // 视频播放配置
    AUTO_PLAY: true, // 自动播放
    DEFAULT_MUTED: true, // 默认静音
    LOOP: true, // 循环播放
};
```

---

## 四、核心技术实现细节

### 4.1 虚拟列表实现

**模板结构**

```vue
<template>
    <div class="video-feed" ref="containerRef">
        <div class="video-wrapper" :style="{ transform: `translateY(${translateY}px)` }">
            <VideoPlayer
                v-for="video in visibleVideos"
                :key="video.id"
                :video="video"
                :is-active="video.absoluteIndex === currentIndex"
                :style="{ transform: `translateY(${video.absoluteIndex * 100}vh)` }"
                @click="handleVideoClick"
            />
        </div>
    </div>
</template>
```

**关键点说明:**

-   每个视频占满整个屏幕 (100vh)
-   使用 `transform: translateY()` 定位, 避免 top/left 触发重排
-   只渲染 `visibleVideos`, 其他 DOM 不存在

### 4.2 滑动手势实现

**事件监听**

```typescript
function setupTouchListeners(element: HTMLElement) {
    element.addEventListener("touchstart", handleTouchStart, { passive: true });
    element.addEventListener("touchmove", handleTouchMove, { passive: false });
    element.addEventListener("touchend", handleTouchEnd);
}

function handleTouchStart(e: TouchEvent) {
    if (isAnimating.value) return;

    startY.value = e.touches[0].clientY;
    startTime.value = Date.now();
    isSwiping.value = true;
}

function handleTouchMove(e: TouchEvent) {
    if (!isSwiping.value || isAnimating.value) return;

    currentY.value = e.touches[0].clientY;
    const deltaY = currentY.value - startY.value;

    // 实时更新容器位置 (添加阻尼效果)
    translateY.value = deltaY * 0.8;

    // 阻止默认滚动行为
    e.preventDefault();
}

function handleTouchEnd() {
    if (!isSwiping.value) return;

    const shouldSwitch = checkSwipe();

    if (shouldSwitch) {
        const direction = currentY.value > startY.value ? "down" : "up";
        switchVideo(direction);
    } else {
        // 回弹动画
        translateY.value = 0;
    }

    isSwiping.value = false;
}
```

### 4.3 视频预加载策略

**视频元素预加载**

```typescript
// 当前视频的前后各 1 个视频预加载
watch(currentIndex, (newIndex) => {
    const preloadIndexes = [newIndex - 1, newIndex + 1];

    preloadIndexes.forEach((index) => {
        if (index >= 0 && index < videos.value.length) {
            const video = videos.value[index];
            // 创建隐藏的 video 元素进行预加载
            preloadVideo(video.videoUrl);
        }
    });
});

function preloadVideo(url: string) {
    if (preloadCache.has(url)) return;

    const video = document.createElement("video");
    video.src = url;
    video.preload = "auto";
    video.muted = true;
    video.style.display = "none";

    // 加载第一帧
    video.load();

    preloadCache.set(url, video);

    // 缓存管理: 最多缓存 5 个
    if (preloadCache.size > 5) {
        const firstKey = preloadCache.keys().next().value;
        preloadCache.delete(firstKey);
    }
}
```

### 4.4 内存管理

**DOM 回收机制**

```typescript
// 使用 v-if 而非 v-show 确保 DOM 完全销毁
const visibleVideos = computed(() => {
    const [start, end] = renderRange.value;
    return videos.value.slice(start, end + 1).map((video, index) => ({
        ...video,
        absoluteIndex: start + index,
    }));
});

// 组件卸载时清理视频资源
onUnmounted(() => {
    visibleVideos.value.forEach((video) => {
        const videoElement = document.querySelector(`video[data-id="${video.id}"]`);
        if (videoElement) {
            videoElement.pause();
            videoElement.src = "";
            videoElement.load();
        }
    });

    // 清空预加载缓存
    preloadCache.clear();
});
```

---

## 五、API 设计

### 5.1 Request 封装

```typescript
// api/request.ts
interface RequestConfig {
    method?: "GET" | "POST";
    headers?: Record<string, string>;
    body?: any;
    timeout?: number;
}

interface ApiResponse<T = any> {
    code: number;
    data: T;
    message?: string;
}

export async function request<T>(url: string, config: RequestConfig = {}): Promise<ApiResponse<T>> {
    const { method = "GET", headers = {}, body, timeout = 10000 } = config;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
        const response = await fetch(url, {
            method,
            headers: {
                "Content-Type": "application/json",
                ...headers,
            },
            body: body ? JSON.stringify(body) : undefined,
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        return await response.json();
    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error("Request timeout");
        }
        throw error;
    }
}
```

### 5.2 Video API

```typescript
// api/video.ts
import { request } from "./request";
import type { VideoItem, VideoListResponse } from "@/types/video";

export interface FetchVideosParams {
    page: number;
    pageSize: number;
}

export async function fetchVideos(params: FetchVideosParams) {
    return request<VideoListResponse>("/api/videos", {
        method: "GET",
        // 将 params 转换为 query string
        // 实际使用时需要拼接到 URL
    });
}
```

---

## 六、类型定义

```typescript
// types/video.ts
export interface VideoAuthor {
    id: string;
    nickname: string;
    avatar: string;
}

export interface VideoStats {
    likes: number;
    comments: number;
    shares: number;
}

export interface VideoItem {
    id: string;
    videoUrl: string;
    coverUrl: string;
    title: string;
    description: string;
    author: VideoAuthor;
    stats: VideoStats;
    duration: number;
}

export interface VideoListResponse {
    list: VideoItem[];
    hasMore: boolean;
}
```

---

## 七、性能优化策略

### 7.1 渲染性能

1. **虚拟列表**: 只渲染可见 + 前后各 2 个视频, 减少 DOM 数量
2. **使用 Transform**: 避免触发 reflow, 优先使用 GPU 加速
3. **防抖节流**: 滑动事件使用 RAF (requestAnimationFrame) 优化
4. **懒加载**: 封面图使用 `loading="lazy"` 属性

### 7.2 网络性能

1. **分页加载**: 每次只加载 10 条数据
2. **预加载策略**: 前后各预加载 1-2 个视频
3. **并发控制**: 最多同时加载 3 个视频
4. **缓存机制**: 使用 Map 缓存已加载的视频数据

### 7.3 内存管理

1. **DOM 回收**: 超出渲染范围的视频完全销毁
2. **视频资源释放**: 暂停时清空 src, 调用 load()
3. **预加载缓存限制**: 最多缓存 5 个视频
4. **定时清理**: 长时间使用时定期清理无用缓存

### 7.4 体验优化

1. **骨架屏**: 加载时显示视频骨架屏
2. **加载指示器**: 底部显示加载动画
3. **错误重试**: 失败时显示重试按钮
4. **平滑动画**: 使用 CSS transition 而非 JS 动画

---

## 八、开发阶段实施计划

### 阶段一: MVP 最小可用版本 (2-3 天)

**目标**: 实现基础的视频播放和切换功能

**任务清单**:

1. 搭建项目基础结构

    - 创建目录结构
    - 配置 TypeScript 类型
    - 创建基础组件骨架

2. 实现固定数据播放

    - 创建 10 条 Mock 数据
    - 实现 VideoPlayer 基础组件
    - 实现视频自动播放/暂停

3. 实现简单切换

    - 监听触摸事件
    - 实现上下切换 (无动画)
    - 更新当前视频索引

4. 基础信息展示
    - VideoInfo 组件
    - 显示标题、作者、统计数据

**验收标准**:

-   ✓ 可以播放视频
-   ✓ 点击可以暂停/播放
-   ✓ 可以上下切换视频
-   ✓ 显示视频基础信息

### 阶段二: 核心功能完善 (3-4 天)

**目标**: 实现虚拟列表、滑动动画、数据加载

**任务清单**:

1. 实现虚拟列表

    - useVideoManager composable
    - 渲染范围计算
    - DOM 动态创建/销毁

2. 优化滑动交互

    - 完整的手势处理 (距离 + 速度)
    - 切换动画
    - 回弹效果

3. 接口集成

    - 封装 Fetch 请求
    - 实现 fetchVideos API
    - 分页加载逻辑

4. 预加载机制

    - 视频元素预加载
    - 触发时机控制
    - 缓存管理

**验收标准**:

-   ✓ 滑动流畅, 有过渡动画
-   ✓ 长列表不卡顿 (50+ 条)
-   ✓ 自动加载下一页
-   ✓ 视频切换无明显延迟

### 阶段三: 体验优化 (2-3 天)

**目标**: 完善加载状态、错误处理、性能优化

**任务清单**:

1. 加载状态

    - LoadingState 组件
    - 视频加载中显示 loading
    - 数据请求时显示指示器

2. 错误处理

    - 视频加载失败提示
    - 网络请求失败提示
    - 重试机制

3. 性能优化

    - 防抖节流
    - 内存监控
    - 预加载策略调优

4. 移动端适配
    - 测试不同机型
    - 兼容性处理
    - 视频播放兼容性

**验收标准**:

-   ✓ 各种加载状态正常显示
-   ✓ 错误可以正常处理和重试
-   ✓ iOS Safari 和 Android Chrome 正常运行
-   ✓ 长时间使用无性能问题

---

## 九、技术难点和解决方案

### 9.1 移动端视频自动播放

**问题**: iOS Safari 和部分 Android 浏览器限制视频自动播放

**解决方案**:

1. 设置 `muted` 属性允许静音自动播放
2. 添加 `playsinline` 等属性避免全屏播放
3. 首次播放失败时显示播放按钮, 引导用户点击
4. 使用用户交互后的 Promise 链调用 play()

```typescript
async function attemptAutoPlay(videoElement: HTMLVideoElement) {
    try {
        videoElement.muted = true;
        await videoElement.play();
        return true;
    } catch (error) {
        console.warn("Autoplay failed, requiring user interaction");
        return false;
    }
}
```

### 9.2 虚拟列表索引计算

**问题**: 删除 DOM 后索引错位, 导致视频定位错误

**解决方案**:

1. 使用 `absoluteIndex` 标记在完整列表中的位置
2. 基于 `absoluteIndex` 计算 translateY 偏移量
3. 渲染时只传递需要的数据, 避免索引混乱

```typescript
const visibleVideos = computed(() => {
    const [start, end] = renderRange.value;
    return videos.value.slice(start, end + 1).map((video, idx) => ({
        ...video,
        absoluteIndex: start + idx, // 关键: 保留原始索引
    }));
});
```

### 9.3 滑动手势冲突

**问题**: 纵向滑动和视频进度条横向拖动冲突

**解决方案**:

1. 判断滑动方向, 纵向滑动时 `preventDefault()`
2. 进度条区域单独监听, 阻止事件冒泡
3. 添加触摸开始时的方向判断

```typescript
function handleTouchMove(e: TouchEvent) {
    const deltaX = Math.abs(e.touches[0].clientX - startX.value);
    const deltaY = Math.abs(e.touches[0].clientY - startY.value);

    // 纵向滑动才阻止默认行为
    if (deltaY > deltaX) {
        e.preventDefault();
    }
}
```

### 9.4 内存泄漏

**问题**: 长时间使用后内存占用过高, 页面卡顿

**解决方案**:

1. 及时销毁未使用的视频元素
2. 清空视频 src 后调用 `load()` 释放资源
3. 限制预加载缓存数量
4. 使用 WeakMap 管理引用

```typescript
function cleanupVideo(videoElement: HTMLVideoElement) {
    videoElement.pause();
    videoElement.removeAttribute("src");
    videoElement.load();
}
```

---

## 十、测试策略

### 10.1 单元测试

**测试范围**:

-   Composables 核心逻辑 (useSwipe, useVideoManager)
-   工具函数 (格式化、计算等)
-   API 请求封装

**示例**:

```typescript
// useVideoManager.test.ts
import { describe, it, expect } from "vitest";
import { useVideoManager } from "./useVideoManager";

describe("useVideoManager", () => {
    it("should calculate render range correctly", () => {
        const { renderRange, currentIndex, videos } = useVideoManager();

        videos.value = Array(10)
            .fill(null)
            .map((_, i) => ({ id: `${i}` }));
        currentIndex.value = 5;

        expect(renderRange.value).toEqual([3, 7]);
    });
});
```

### 10.2 组件测试

**测试范围**:

-   VideoPlayer 播放/暂停交互
-   VideoInfo 数据渲染
-   LoadingState 状态切换

**示例**:

```typescript
// VideoPlayer.test.ts
import { render, fireEvent } from "@testing-library/vue";
import VideoPlayer from "./VideoPlayer.vue";

it("should toggle play/pause on click", async () => {
    const { getByTestId } = render(VideoPlayer, {
        props: { video: mockVideo, isActive: true },
    });

    const video = getByTestId("video-element");
    await fireEvent.click(video);

    expect(video.paused).toBe(true);
});
```

### 10.3 集成测试

**测试范围**:

-   滑动切换流程
-   数据加载流程
-   错误处理流程

### 10.4 兼容性测试

**测试设备**:

-   iOS 12+ (Safari)
-   Android 8+ (Chrome)
-   主流分辨率 (375px, 390px, 414px, 428px)

**测试项**:

-   视频自动播放
-   触摸手势响应
-   性能表现
-   内存占用

---

## 十一、上线检查清单

### 11.1 功能完整性

-   [ ] 视频可以正常播放/暂停
-   [ ] 上下滑动切换流畅
-   [ ] 自动加载下一页数据
-   [ ] 视频信息正确显示
-   [ ] 加载状态正常显示
-   [ ] 错误可以正常处理

### 11.2 性能指标

-   [ ] 首屏加载 < 3s
-   [ ] 视频切换延迟 < 500ms
-   [ ] 滑动 50+ 条视频无卡顿
-   [ ] 内存占用 < 200MB

### 11.3 兼容性

-   [ ] iOS Safari 正常运行
-   [ ] Android Chrome 正常运行
-   [ ] 不同分辨率正常显示
-   [ ] 横竖屏切换正常

### 11.4 代码质量

-   [ ] 通过 ESLint 检查
-   [ ] 无 TypeScript 类型错误
-   [ ] 核心逻辑有单元测试
-   [ ] 代码有必要的注释

---

## 十二、后续优化方向

### 12.1 功能增强

-   双击点赞动画
-   评论列表展示
-   分享功能
-   关注作者
-   视频下载

### 12.2 性能优化

-   Service Worker 缓存
-   CDN 加速
-   视频压缩
-   图片 WebP 格式
-   Skeleton Screen

### 12.3 体验优化

-   视频画质切换
-   倍速播放
-   手势引导
-   震动反馈
-   深色模式

---

## 附录

### A. 参考资源

-   Vue 3 官方文档: https://vuejs.org/
-   TypeScript 手册: https://www.typescriptlang.org/docs/
-   MDN Video API: https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement
-   MDN Touch Events: https://developer.mozilla.org/en-US/docs/Web/API/Touch_events
-   Fetch API: https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API

### B. 相关工具

-   Chrome DevTools Performance: 性能分析
-   Chrome DevTools Memory: 内存分析
-   Safari Web Inspector: iOS 调试
-   Eruda: 移动端调试工具
