# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a mobile H5 short video infinite feed application, similar to TikTok, built with Vue 3 + TypeScript + Vite. The app features vertical scrolling, auto-play videos, virtual list rendering, and infinite scroll loading.

## Common Commands

### Development

-   `pnpm dev` - Start development server
-   `pnpm build` - Build for production (runs type check then builds)
-   `pnpm preview` - Preview production build
-   `pnpm test` - Run all tests with Vitest

### Type Checking

-   `vue-tsc -b` - Run TypeScript type checking (included in build)

## Architecture Overview

### Core Design Pattern: Composables-First Architecture

This project uses Vue 3 Composition API with a composables-based architecture. Business logic is separated into reusable composable functions, not components.

**Key Composables** (located in `src/views/VideoFeed/composables/`):

1. **`useVideoManager`** - Virtual list management

    - Calculates render range (current index ± 2 videos)
    - Manages visible videos with `absoluteIndex` tracking
    - Triggers preload when approaching end (threshold: 3 items)
    - Provides `next()`, `prev()`, `goTo()` navigation methods

2. **`useDataLoader`** - Pagination and data fetching

    - Wraps video API with loading/error state management
    - Implements retry mechanism for failed requests
    - Prevents duplicate requests with loading flags
    - Integrates with `VIDEO_CONFIG.PAGE_SIZE` and `PRELOAD_THRESHOLD`

3. **`useSwipe`** - Touch gesture handling

    - Monitors touch events with dual thresholds: distance (30% screen height) OR velocity (0.5 px/ms)
    - Applies 0.8x damping effect during drag
    - Executes CSS transition animation (300ms) on commit
    - Emits `onNext`/`onPrev` after animation completes

4. **`useVideoPlayer`** - Video playback control
    - Auto-play when `isVisible` becomes true
    - Handles iOS Safari autoplay restrictions (muted first play)
    - Manages video event listeners (timeupdate, progress, ended, error)
    - Cleans up video resources on unmount (pause + clear src + load)

### Virtual List Implementation

Only 5 videos are rendered at once (current ± 2). The key insight:

```typescript
// Each video has TWO positions:
// 1. absoluteIndex - position in full dataset
// 2. array index - position in visible slice

// Transform calculation uses absoluteIndex to maintain correct positioning:
transform: `translateY(${video.absoluteIndex * 100}vh)`;
```

When scrolling, old videos are completely destroyed (not hidden with `v-show`), and new videos are created. This prevents memory leaks with 50+ videos.

### Memory Management Strategy

1. **Video element cleanup**: On unmount, `pause()` → clear `src` → `load()` to release decoder resources
2. **Preload cache** (`src/utils/videoPreload.ts`): LRU cache limited to 5 videos max
3. **DOM recycling**: Virtual list destroys out-of-range elements using `v-if` rendering

### Configuration System

All magic numbers are centralized in `src/config/video.ts`:

```typescript
VIDEO_CONFIG = {
    RENDER_BUFFER: 2, // Visible range padding
    SWIPE_THRESHOLD: 0.3, // 30% of screen height
    VELOCITY_THRESHOLD: 0.5, // px/ms
    ANIMATION_DURATION: 300, // ms
    PAGE_SIZE: 10,
    PRELOAD_THRESHOLD: 3, // Items from end to trigger load
    // ...
};
```

Always read from `VIDEO_CONFIG` instead of hardcoding values.

### API Layer Structure

-   **`src/api/request.ts`**: Fetch API wrapper with AbortController timeout (default 10s)
-   **`src/api/video.ts`**: Video-specific endpoints, returns typed `ApiResponse<T>`

API expects this response format:

```typescript
{
    code: 0,           // 0 = success
    data: {
        list: VideoItem[],
        hasMore: boolean
    }
}
```

### Type System

All video-related types are in `src/types/video.ts`:

-   `VideoItem` - Single video with author, stats, URLs
-   `VideoListResponse` - API response wrapper
-   `VideoAuthor`, `VideoStats` - Nested structures

Use these types, don't redefine similar interfaces.

### Development Stages

The project follows a 3-stage roadmap (see `src/docs/tech-docs.md` for details):

1. **Stage 1 (MVP)**: Basic playback + simple swipe + mock data → Already complete
2. **Stage 2 (Core)**: Virtual list + animations + API integration + preload → Currently implementing
3. **Stage 3 (Polish)**: Loading states + error handling + performance tuning

When implementing features, refer to the corresponding stage checklist in tech-docs.md.

## Path Aliases

-   `@/` → `src/` (configured in vite.config.ts)

## Testing Setup

-   Framework: Vitest with `@testing-library/vue`
-   Environment: happy-dom (simulates browser DOM)
-   Globals enabled: Can use `describe`, `it`, `expect` without imports

## Mobile Optimization Notes

1. **Video autoplay**: Must set `muted` and `playsinline` attributes for iOS Safari
2. **Touch events**: Use `{ passive: false }` on `touchmove` to enable `preventDefault()`
3. **Transform over position**: Always use `transform: translateY()` instead of `top` for 60fps animations
4. **px to viewport**: Project uses `postcss-px-to-viewport-8-plugin` for responsive units

## Important Constraints

-   Target platform: Mobile H5 (iOS 12+ Safari, Android 8+ Chrome)
-   Video format: MP4 only
-   Screen width range: 375px - 428px
-   Performance target: No lag with 50+ videos in session
