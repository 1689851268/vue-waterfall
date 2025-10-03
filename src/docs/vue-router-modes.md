# Vue Router 路由模式与最佳实践

## 模式总览

| 模式    | History 工厂             | URL 形态                     | 兼容性       | SEO 友好                 | 服务器配置         |
| ------- | ------------------------ | ---------------------------- | ------------ | ------------------------ | ------------------ |
| Hash    | `createWebHashHistory()` | `https://example.com/#/home` | 极高         | 较弱                     | 无需               |
| History | `createWebHistory()`     | `https://example.com/home`   | 现代浏览器   | 最佳 (配合 SSR / 预渲染) | 需要回退到入口文件 |
| Memory  | `createMemoryHistory()`  | 无 (内存)                    | 非浏览器环境 | 不适用                   | 无需               |

## 何时选择哪种模式

-   Hash: 静态托管、后端不可控、需零配置上线、内网与低成本场景.
-   History: 可配置服务器重写、追求美观 URL 与 SEO、现代 Web 项目首选.
-   Memory: SSR 服务端渲染阶段、自动化测试、非浏览器容器 (如 Electron、Tauri 等部分场景).

## 示例 (按环境选择 History / Hash / Memory)

```ts
// src/router/index.ts
import { createRouter, createWebHistory, createWebHashHistory, createMemoryHistory } from "vue-router";

const routes = [
    { path: "/", component: () => import("../pages/Home.vue") },
    { path: "/about", component: () => import("../pages/About.vue") },
];

const isServer = typeof window === "undefined";

const history = isServer
    ? createMemoryHistory()
    : import.meta.env.VITE_USE_HASH === "true"
    ? createWebHashHistory()
    : createWebHistory();

export const router = createRouter({ history, routes });
```

## History 模式的服务器配置 (避免子路由直达 404)

-   Nginx

```nginx
location / {
    try_files $uri $uri/ /index.html;
}
```

-   Node/Express

```js
app.use(require("connect-history-api-fallback")());
app.use(express.static("dist"));
```

## 性能与可维护性建议

-   路由懒加载与代码分割: `() => import('...')`, 降低首屏与跳转开销.
-   结合 `keep-alive` 做页面级缓存 (谨慎评估内存与数据一致性).
-   将路由创建与路由表分离, 集中管理守卫与鉴权逻辑, 提升可维护性.

## 常见问题排查

-   History 直达子路由 404: 确认服务器已将未命中文件回退到 `index.html`.
-   SSR 首屏与客户端激活: 服务端使用 `createMemoryHistory`, 客户端使用 `createWebHistory`.
-   静态托管平台不可配置重写: 使用 Hash 模式以避免 404.

## 面试回答: Hash 模式和 History 模式的区别

### 实现与事件差异

-   Hash: 变更 `location.hash`, 触发 `hashchange`; 片段符号 `#` 及其后内容不会被浏览器当作路径发送给服务器.
-   History: 通过 `pushState` / `replaceState` 改写可见路径, 浏览器地址栏变化; 回退 / 前进触发 `popstate`. 用户直达 `/about` 会产生真实 HTTP 请求, 需服务器回退到入口.

### 刷新 / 直达 / 回滚矩阵

-   刷新: Hash 总是本地生效; History 依赖服务器回退规则 (Nginx `try_files` 等).
-   直达深链: Hash 无须配置; History 若无回退将 404.
-   回退 / 前进: 二者均支持; History 可结合 `scrollBehavior` 恢复滚动与锚点.

### SSR、子路径与 `base`

-   SSR: 服务端使用 `createMemoryHistory`, 客户端使用 `createWebHistory`. 路由表需一致以避免水合不匹配.
-   子路径部署: 为子目录应用设置 `base`, 如：

```ts
// main.ts 或 router/index.ts
import { createWebHistory } from "vue-router";
const history = createWebHistory(import.meta.env.BASE_URL || "/app/");
```

-   Nginx 子路径回退：

```nginx
location /app/ {
    try_files $uri $uri/ /app/index.html;
}
```

### API 与 SPA 回退的边界

-   避免将 API 请求也回退到 `index.html`. 正确做法是先命中 API，再做 SPA 回退：

```nginx
location /api/ { proxy_pass http://127.0.0.1:3000; }
location / { try_files $uri $uri/ /index.html; }
```

```js
// Express
app.use("/api", apiRouter);
app.use(require("connect-history-api-fallback")());
app.use(express.static("dist"));
```

### SEO 与分析

-   Hash 对传统爬虫不友好; History 可配合 SSR / 预渲染与 `meta` 标签实现更完善的收录与社交分享卡片.
-   埋点建议: 在路由完成后记录虚拟 PV：

```ts
router.afterEach((to) => {
    window.gtag?.("event", "page_view", { page_path: to.fullPath });
});
```

### 编码与安全细节

-   URL 编码: 注意路径中保留字符与编码, 特别是反向代理与 WAF 下的 `%2F`、`%23` 等.
-   Service Worker: History 模式下离线缓存策略需与回退规则配合, 避免离线命中错误资源.

### 常见陷阱与排错

-   直达 404: 服务器未配置回退; 优先检查 Nginx `try_files` 规则是否生效.
-   子路径 404: 未设置 `base` 或静态资源引用未加 `BASE_URL` 前缀.
-   SSR 水合告警: 服务端与客户端路由表 / 初始 URL 不一致或 `base` 不一致.
-   API 被回退: 回退规则顺序错误, 导致 `/api/*` 被错误重写到 `index.html`.

### 决策准则

-   能配置服务器回退与需要 SEO / 美观 URL ⇒ History.
-   后端不可控或静态托管 ⇒ Hash.
-   SSR 渲染阶段 ⇒ Memory (服务端) + History (客户端).
