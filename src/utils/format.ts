/**
 * 格式化工具函数
 */

/**
 * 格式化数字为易读格式
 * @example formatNumber(1234) => "1.2k"
 * @example formatNumber(12345) => "1.2w"
 */
export function formatNumber(num: number): string {
    if (num < 1000) {
        return num.toString();
    }

    if (num < 10000) {
        return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    }

    return (num / 10000).toFixed(1).replace(/\.0$/, '') + 'w';
}

/**
 * 格式化时间为 mm:ss 格式
 * @example formatTime(125) => "02:05"
 */
export function formatTime(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * 格式化日期为相对时间
 * @example formatRelativeTime(Date.now() - 3600000) => "1小时前"
 */
export function formatRelativeTime(timestamp: number): string {
    const now = Date.now();
    const diff = now - timestamp;

    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
        return `${days}天前`;
    }

    if (hours > 0) {
        return `${hours}小时前`;
    }

    if (minutes > 0) {
        return `${minutes}分钟前`;
    }

    return '刚刚';
}
