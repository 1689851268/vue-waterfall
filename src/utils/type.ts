/**
 * 瀑布流卡片项数据结构
 */
export interface WaterfallItem {
    // 唯一标识符
    id: string | number;
    // 卡片高度 (px)
    height: number;
    // 卡片显示内容
    content: string;
}
