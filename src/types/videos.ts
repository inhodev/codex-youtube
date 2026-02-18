export type CategoryId =
  | "ai"
  | "coding"
  | "design"
  | "startup"
  | "planning"
  | "marketing";

export interface VideoItem {
  id: string;
  categoryId: CategoryId;
  title: string;
  channelTitle: string;
  channelId: string | null;
  channelVerified: boolean;
  channelFollowerCount: number | null;
  url: string;
  thumbnail: string;
  description: string;
  titleKo?: string;
  summaryKo?: string;
  durationSec: number | null;
  views: number;
  publishedAt: string | null;
  language: "ko" | "global";
  sourceQuery: string;
  reasonKo: string;
  score: number;
  rank: number;
}

export interface VideoCategory {
  id: CategoryId;
  labelKo: string;
  descriptionKo: string;
  queries: string[];
}

export interface VideoData {
  generatedAt: string;
  locale: string;
  videosPerCategory: number;
  categories: VideoCategory[];
  videosByCategory: Record<CategoryId, VideoItem[]>;
}
