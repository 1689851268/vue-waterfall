1. 什么是顶级域名?

答:

-   顶级域名 (Top-Level Domain, TLD) 是 DNS 根之下的第一层, 如 `.com`、`.cn`、`.org`.
-   常见易混概念: `example.com` 是该域的根域/裸域 (apex/zone apex), 不是 TLD; `www.example.com` 是子域名.
-   约束: 根域名不能设置 `CNAME` (与 `SOA/NS` 冲突), 若要接入 CDN, 需使用 `A/AAAA` 或 DNS 厂商提供的 `ALIAS/ANAME/CNAME Flattening`.
-   解析实践: 子域通常用 `CNAME` 指向上游服务 (如 CDN/ELB), 根域用 `A/AAAA` 或 `ALIAS`.
-   截至 2025-09, 以上仍为权威且稳定的 DNS 规范与业界实践.

2. 301/308 表示什么?

答:

-   二者都是永久重定向 (Permanent Redirect), 用于 SEO 规范化与迁移.
-   差异: `301 Moved Permanently` 历史上可能将 `POST` 变为 `GET`; `308 Permanent Redirect` 明确要求保留原 HTTP 方法与请求体.
-   建议: 新系统更推荐 `308`, 以避免方法与语义被更改; 老站点或需要兼容旧客户端时才使用 `301`.
-   缓存: 浏览器与中间层会长期缓存永久重定向; 修改策略需谨慎并预留回滚窗口.

3. SAN 是什么东西?

答:

-   SAN (Subject Alternative Name) 是 X.509 证书扩展, 用于声明证书覆盖的主机名列表.
-   HTTPS 证书验证首看 SAN, 而非 Common Name; 每个需要被覆盖的主机名都应写入 SAN.
-   通配规则: `*.example.com` 仅覆盖一级子域 (如 `www.example.com`), 不覆盖根域 `example.com` 也不覆盖多级 `a.b.example.com`.
-   实务: 若同时支持根域与 `www`, 证书应包含 `example.com` 与 `www.example.com` 两个 SAN 项.
-   相关: SNI 通过握手指明目标主机名, 服务器需提供匹配 SAN 的证书.

4. HSTS 是什么东西?

答:

-   HSTS (HTTP Strict-Transport-Security) 通过响应头强制浏览器仅用 HTTPS 访问目标域名.
-   基本形态: `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`.
-   影响: 一旦生效, 浏览器将拒绝明文 HTTP, 也会阻止证书不可信/主机名不匹配等“降级访问”.
-   Preload: 提交到浏览器的预加载列表后, 首次访问前就会强制 HTTPS; 上线前务必确认证书/子域全覆盖, 否则可能导致不可访问.
-   回滚: 需先下线 preload 并降低 `max-age`, 等待缓存过期; 操作周期长, 应谨慎启用.

5. IPv4 和 IPv6 有什么区别?

答:

-   地址长度: IPv4 为 32 位 (如 `203.0.113.10`), IPv6 为 128 位 (如 `2001:db8::1`).
-   连接特性: IPv6 倾向端到端, 对 NAT 依赖更小; IPv4 常见 NAT/CGNAT.
-   DNS 记录: IPv4 用 `A`, IPv6 用 `AAAA`; 双栈部署需同时提供 `A/AAAA` 并监控可达性.
-   选择策略: 现代系统使用 Happy Eyeballs (RFC 8305) 并行尝试, 以获得更快/更稳的连接.
-   实务: 建议逐步启用 IPv6 (网络、网关、证书、监控均需覆盖), 并以灰度方式验证用户体验.

6. ELB 是什么东西?

答:

-   ELB (Elastic Load Balancing) 是 AWS 的弹性负载均衡服务, 通过 DNS 名称暴露, 后端节点可弹性伸缩.
-   类型: ALB (L7 HTTP/HTTPS, 具路径/主机路由), NLB (L4 TCP/UDP/TLS, 极低延迟/高吞吐), GWLB (L3-4, 面向网络设备链).
-   解析形态: 一般通过 `CNAME` 指向 `*.elb.amazonaws.com`; IP 会动态变化, 不建议直配 `A`.
-   健康检查与高可用: 自动摘除不健康实例, 跨可用区分发; 搭配 `Route 53` 可实现全局容灾.
-   与根域: 根域需用 `ALIAS/ANAME` 指向 ELB 域名或在上游前置 CDN; 不能直接用 `CNAME`.

7. SNI 是什么东西?

答:

-   SNI (Server Name Indication) 是 TLS 扩展, 客户端在 TLS 握手一开始就告知要访问的主机名.
-   作用: 同一 IP/端口可承载多个证书/站点 (虚拟主机), 服务器据此返回匹配该主机名的证书.
-   关系: SNI 指明主机名 → 服务器选择证书 → 证书的 SAN 必须包含该主机名, 否则浏览器报证书不匹配.
-   兼容性: 现代浏览器/系统均支持 SNI; 极少数老旧客户端(如非常老的嵌入式)不支持, 需独占 IP 才能服务.
-   实务: 部署多域名站点/多租户时必须开启 SNI; 结合 ALPN 可协商 HTTP/2/3, 但 SNI 与 ALPN 分属不同扩展.

8. TLS 是什么?

答:

-   TLS (Transport Layer Security) 是互联网传输层加密协议, 是 SSL 的后继; 截至 2025-09, 主流与最新稳定版本为 TLS 1.3 (RFC 8446), TLS 1.2 仍广泛保留用于兼容.
-   目标: 提供机密性 (加密)、完整性 (防篡改) 与身份认证 (基于 X.509 证书/CA 信任链).
-   关键机制: 握手 (协商密钥与算法)、对称加密 (性能好)、AEAD (如 AES-GCM/ChaCha20-Poly1305)、前向保密 PFS (常见 ECDHE)、证书与 SAN、SNI 指明主机名、ALPN 协商上层协议、会话复用/0-RTT (TLS 1.3).
-   版本与加密套件建议: 优先启用 TLS 1.3; 同时保留安全的 TLS 1.2 套件 (如 ECDHE-ECDSA-AES128-GCM-SHA256 或 ECDHE-RSA-AES128-GCM-SHA256); 禁用 TLS 1.0/1.1 与弱套件 (CBC、RC4、NULL、EXPORT 等).
-   与 HTTP/2/3 的关系: HTTP/2 通常运行在 TLS 之上并经 ALPN 协商 `h2`; HTTP/3 基于 QUIC, 内置使用 TLS 1.3.
-   运维实践: 全站 HTTPS + HSTS; 证书覆盖根域与子域所需 SAN; 开启 OCSP Stapling/Session Resumption; 采用 ACME 自动化续期; 定期安全扫描与协议/套件审计.

9. SSL 是什么?

答:

-   SSL (Secure Sockets Layer) 是早期的加密协议, 现已被 TLS 取代; SSL 2.0/3.0 在 2011-2015 年间被逐步废弃 (POODLE 等漏洞).
-   关系: 业界口语常说“SSL 证书”, 实际是“TLS 证书”; 证书格式(X.509)与 PKI 体系并不区分 SSL/TLS, 协议版本差异在握手/加密套件.
-   现状: 生产环境必须禁用 SSL 2.0/3.0; 若需兼容旧端, 仅在隔离环境中谨慎保留安全的 TLS 1.2, 并严控加密套件.
-   迁移建议: 全面启用 TLS 1.3, 合理的 TLS 1.2 回退; 配合 HSTS/OCSP Stapling/自动化续期, 保持协议与套件的安全基线.
