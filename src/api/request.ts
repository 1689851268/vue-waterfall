/**
 * HTTP 请求封装 (基于 Fetch API)
 */

export interface RequestConfig {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    headers?: Record<string, string>;
    body?: Record<string, unknown>;
    timeout?: number;
}

export interface ApiResponse<T = Record<string, unknown>> {
    code: number;
    data: T;
    message?: string;
}

/**
 * 统一请求方法
 */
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
    } catch (error: unknown) {
        if (error instanceof Error && error.name === "AbortError") {
            throw new Error("Request timeout");
        }
        throw error;
    }
}
