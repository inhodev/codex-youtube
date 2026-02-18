#!/usr/bin/env node

import { execFile } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const OUTPUT_FILE = "src/data/videos.json";
const RESULTS_PER_QUERY = 30;
const VIDEOS_PER_CATEGORY = 20;
const NOW = Date.now();

const CATEGORY_DEFS = [
  {
    id: "ai",
    labelKo: "AI",
    descriptionKo: "생성형 AI, 자동화, LLM, 에이전트 등 실무 중심 최신 영상",
    queries: [
      "AI 트렌드 2026",
      "artificial intelligence trends 2026",
      "생성형 AI 업무 자동화",
      "LLM agents production",
    ],
  },
  {
    id: "coding",
    labelKo: "코딩",
    descriptionKo: "소프트웨어 엔지니어링, 개발 생산성, 최신 기술 스택",
    queries: [
      "코딩 트렌드 2026",
      "software engineering best practices 2026",
      "system design coding interview",
      "개발자 생산성 툴",
    ],
  },
  {
    id: "design",
    labelKo: "디자인",
    descriptionKo: "UI/UX, 브랜딩, Figma 워크플로, 디자인 사고",
    queries: [
      "디자인 트렌드 2026",
      "UI UX design process",
      "Figma workflow 2026",
      "브랜드 디자인 전략",
      "graphic design tutorial",
    ],
  },
  {
    id: "startup",
    labelKo: "창업",
    descriptionKo: "창업 전략, 투자 유치, 제품-시장 적합성, 성장 운영",
    queries: [
      "스타트업 창업 전략 2026",
      "startup fundraising advice",
      "Y Combinator startup advice",
      "창업가 인터뷰",
    ],
  },
  {
    id: "planning",
    labelKo: "기획",
    descriptionKo: "서비스 기획, PM 실행 프레임워크, 로드맵 수립",
    queries: [
      "서비스 기획 실무",
      "product management roadmap",
      "PM case study",
      "기획자 역량",
      "product manager interview",
      "제품 기획 전략",
    ],
  },
  {
    id: "marketing",
    labelKo: "마케팅",
    descriptionKo: "디지털 마케팅, 콘텐츠 전략, 브랜딩, 퍼포먼스 최적화",
    queries: [
      "마케팅 트렌드 2026",
      "digital marketing strategy 2026",
      "growth marketing case study",
      "브랜드 마케팅 전략",
    ],
  },
];

function hasHangul(text = "") {
  return /[가-힣]/.test(text);
}

function parseUploadDate(uploadDate) {
  if (!uploadDate || uploadDate.length !== 8) {
    return null;
  }

  const y = Number(uploadDate.slice(0, 4));
  const m = Number(uploadDate.slice(4, 6)) - 1;
  const d = Number(uploadDate.slice(6, 8));
  const date = new Date(Date.UTC(y, m, d, 0, 0, 0));
  return Number.isNaN(date.getTime()) ? null : date;
}

function computeRecencyScore(timestamp, uploadDate) {
  let publishedAt = null;
  if (timestamp) {
    publishedAt = new Date(timestamp * 1000);
  } else {
    publishedAt = parseUploadDate(uploadDate);
  }
  if (!publishedAt) {
    return 0.18;
  }
  const days = (NOW - publishedAt.getTime()) / (1000 * 60 * 60 * 24);
  return Math.max(0, Math.min(1, 1 - days / 180));
}

function toIsoDate(timestamp, uploadDate) {
  if (timestamp) {
    return new Date(timestamp * 1000).toISOString();
  }
  const parsed = parseUploadDate(uploadDate);
  return parsed ? parsed.toISOString() : null;
}

function buildReason(video, recencyScore) {
  const reasons = [];
  if (video.channel_is_verified) {
    reasons.push("검증 채널");
  }
  if ((video.view_count ?? 0) >= 50000) {
    reasons.push("조회수 높음");
  }
  if (recencyScore >= 0.72) {
    reasons.push("최신 업로드");
  }
  if ((video.channel_follower_count ?? 0) >= 500000) {
    reasons.push("영향력 큰 채널");
  }
  return reasons.slice(0, 3).join(" · ") || "최근 화제 주제";
}

function scoreVideo(video, recencyScore) {
  const views = Math.max(1, Number(video.view_count) || 0);
  const followers = Math.max(1, Number(video.channel_follower_count) || 0);
  const popularityScore = Math.log10(views + 1) / 7;
  const channelPowerScore = Math.log10(followers + 1) / 7;
  const verifiedBonus = video.channel_is_verified ? 0.08 : 0;
  const longFormBonus = (video.duration ?? 0) >= 360 ? 0.04 : 0;
  return (
    popularityScore * 0.5 +
    channelPowerScore * 0.2 +
    recencyScore * 0.3 +
    verifiedBonus +
    longFormBonus
  );
}

function toNormalizedVideo(video, categoryId, query) {
  const recencyScore = computeRecencyScore(video.timestamp, video.upload_date);
  const score = scoreVideo(video, recencyScore);
  const language = hasHangul(
    `${video.title ?? ""} ${video.channel ?? ""} ${video.description ?? ""}`,
  )
    ? "ko"
    : "global";

  return {
    id: video.id,
    categoryId,
    title: video.title ?? "제목 없음",
    channelTitle: video.channel ?? "채널 정보 없음",
    channelId: video.channel_id ?? null,
    channelVerified: Boolean(video.channel_is_verified),
    channelFollowerCount: Number(video.channel_follower_count) || null,
    url: `https://www.youtube.com/watch?v=${video.id}`,
    thumbnail:
      video.thumbnail ??
      `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`,
    description: (video.description ?? "").replace(/\s+/g, " ").trim().slice(0, 160),
    durationSec: Number(video.duration) || null,
    views: Number(video.view_count) || 0,
    publishedAt: toIsoDate(video.timestamp, video.upload_date),
    language,
    sourceQuery: query,
    reasonKo: buildReason(video, recencyScore),
    score: Number(score.toFixed(6)),
  };
}

function isVideoEligible(video, categoryId) {
  const duration = Number(video.duration) || 0;
  const views = Number(video.view_count) || 0;
  const followers = Number(video.channel_follower_count) || 0;
  const verified = Boolean(video.channel_is_verified);
  const isPlanning = categoryId === "planning";
  const minViews = isPlanning ? 300 : 1000;
  const minFollowers = isPlanning ? 10000 : 30000;

  if (duration > 0 && duration < 120) {
    return false;
  }
  if (views < minViews) {
    return false;
  }
  if (!verified && followers < minFollowers) {
    return false;
  }
  return true;
}

async function runSearch(query) {
  const args = [
    "--dump-single-json",
    "--flat-playlist",
    "--skip-download",
    "--no-warnings",
    "--quiet",
    "--extractor-args",
    "youtubetab:approximate_date",
    `ytsearchdate${RESULTS_PER_QUERY}:${query}`,
  ];

  const { stdout } = await execFileAsync("yt-dlp", args, {
    maxBuffer: 32 * 1024 * 1024,
    timeout: 90_000,
  });
  const parsed = JSON.parse(stdout);
  return Array.isArray(parsed.entries) ? parsed.entries : [];
}

async function buildCategory(category) {
  const byId = new Map();

  for (const query of category.queries) {
    const results = await runSearch(query);
    for (const rawVideo of results) {
      if (!rawVideo?.id || !isVideoEligible(rawVideo, category.id)) {
        continue;
      }
      const normalized = toNormalizedVideo(rawVideo, category.id, query);
      const existing = byId.get(normalized.id);
      if (!existing || normalized.score > existing.score) {
        byId.set(normalized.id, normalized);
      }
    }
  }

  const sorted = [...byId.values()].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if ((b.views ?? 0) !== (a.views ?? 0)) return (b.views ?? 0) - (a.views ?? 0);
    return String(b.publishedAt ?? "").localeCompare(String(a.publishedAt ?? ""));
  });

  const selected = sorted.slice(0, VIDEOS_PER_CATEGORY).map((video, index) => ({
    ...video,
    rank: index + 1,
  }));

  if (selected.length < VIDEOS_PER_CATEGORY) {
    throw new Error(
      `${category.id} 카테고리 영상이 ${selected.length}개만 수집되었습니다. 검색어를 늘리거나 기준을 완화하세요.`,
    );
  }

  return selected;
}

async function main() {
  console.log("영상 수집 시작...");
  const videosByCategory = {};

  for (const category of CATEGORY_DEFS) {
    process.stdout.write(`- ${category.labelKo} 수집 중... `);
    const videos = await buildCategory(category);
    videosByCategory[category.id] = videos;
    console.log(`${videos.length}개 완료`);
  }

  const output = {
    generatedAt: new Date().toISOString(),
    locale: "ko-KR",
    videosPerCategory: VIDEOS_PER_CATEGORY,
    categories: CATEGORY_DEFS.map((category) => ({
      id: category.id,
      labelKo: category.labelKo,
      descriptionKo: category.descriptionKo,
      queries: category.queries,
    })),
    videosByCategory,
  };

  await mkdir("src/data", { recursive: true });
  await writeFile(OUTPUT_FILE, `${JSON.stringify(output, null, 2)}\n`, "utf8");
  console.log(`완료: ${OUTPUT_FILE}`);
}

main().catch((error) => {
  console.error("\n수집 실패:", error.message);
  process.exitCode = 1;
});
