// 视频作者信息
export interface VideoAuthor {
    id: string;
    nickname: string;
    avatar: string;
}

// 视频统计数据
export interface VideoStats {
    likes: number;
    comments: number;
    shares: number;
}

// 视频项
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

// 视频列表响应
export interface VideoListResponse {
    list: VideoItem[];
    hasMore: boolean;
}
