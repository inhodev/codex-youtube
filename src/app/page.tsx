"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import videosJson from "@/data/videos.json";
import { formatDate, formatDuration, formatViews } from "@/lib/video-utils";
import type { CategoryId, VideoData, VideoItem } from "@/types/videos";

type SortKey = "score" | "latest" | "views";

const VIDEO_DATA = videosJson as VideoData;

export default function Home() {
  const [activeCategory, setActiveCategory] = useState<CategoryId>("ai");
  const [searchText, setSearchText] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("score");

  const categories = VIDEO_DATA.categories;
  const videos = VIDEO_DATA.videosByCategory[activeCategory];
  const activeCategoryMeta = categories.find((item) => item.id === activeCategory);

  const visibleVideos = useMemo(() => {
    const filtered = videos.filter((video) => {
      if (!searchText.trim()) return true;
      const keyword = searchText.trim().toLowerCase();
      return (
        (video.titleKo ?? "").toLowerCase().includes(keyword) ||
        video.title.toLowerCase().includes(keyword) ||
        (video.summaryKo ?? "").toLowerCase().includes(keyword) ||
        video.channelTitle.toLowerCase().includes(keyword) ||
        video.reasonKo.toLowerCase().includes(keyword)
      );
    });

    const copy = [...filtered];
    copy.sort((a, b) => {
      if (sortKey === "latest") {
        return String(b.publishedAt ?? "").localeCompare(String(a.publishedAt ?? ""));
      }
      if (sortKey === "views") {
        return b.views - a.views;
      }
      return b.score - a.score;
    });
    return copy;
  }, [videos, searchText, sortKey]);

  const stats = useMemo(() => {
    const avgViews = Math.round(
      videos.reduce((acc, video) => acc + (video.views ?? 0), 0) / videos.length,
    );
    const koreanCount = videos.filter((video) => video.language === "ko").length;
    const verifiedCount = videos.filter((video) => video.channelVerified).length;
    return { avgViews, koreanCount, verifiedCount };
  }, [videos]);

  return (
    <main className="page-wrap">
      <section className="hero">
        <p className="hero-badge">한국어 큐레이션 플랫폼</p>
        <h1>AI · 코딩 · 디자인 · 창업 · 기획 · 마케팅 영상 탐색</h1>
        <p className="hero-desc">
          최신성과 조회수, 채널 신뢰도를 함께 반영해 분야별 추천 영상을 모았습니다.
          {` `}총 {VIDEO_DATA.categories.length * VIDEO_DATA.videosPerCategory}개를 카테고리별로
          확인할 수 있습니다.
        </p>
        <div className="hero-meta">
          <span>업데이트: {formatDate(VIDEO_DATA.generatedAt)}</span>
          <span>기준: 최신+인기+검증 채널</span>
        </div>
      </section>

      <section className="controls">
        <div className="tabs" role="tablist" aria-label="영상 카테고리 선택">
          {categories.map((category) => (
            <button
              key={category.id}
              className={`tab ${category.id === activeCategory ? "active" : ""}`}
              onClick={() => setActiveCategory(category.id)}
              type="button"
            >
              {category.labelKo}
            </button>
          ))}
        </div>

        <div className="filters">
          <input
            className="search-input"
            type="search"
            value={searchText}
            onChange={(event) => setSearchText(event.target.value)}
            placeholder="제목, 채널, 추천 근거 검색"
            aria-label="영상 검색"
          />
          <div className="sort-box">
            <label htmlFor="sortKey">정렬</label>
            <select
              id="sortKey"
              value={sortKey}
              onChange={(event) => setSortKey(event.target.value as SortKey)}
            >
              <option value="score">추천순</option>
              <option value="latest">최신순</option>
              <option value="views">조회수순</option>
            </select>
          </div>
        </div>
      </section>

      <section className="summary-grid">
        <SummaryCard title="카테고리" value={activeCategoryMeta?.labelKo ?? ""} />
        <SummaryCard title="평균 조회수" value={formatViews(stats.avgViews)} />
        <SummaryCard title="한국어 영상" value={`${stats.koreanCount}개`} />
        <SummaryCard title="검증 채널 영상" value={`${stats.verifiedCount}개`} />
      </section>

      <section className="category-intro">
        <h2>{activeCategoryMeta?.labelKo}</h2>
        <p>{activeCategoryMeta?.descriptionKo}</p>
      </section>

      <section className="video-grid">
        {visibleVideos.length > 0 ? (
          visibleVideos.map((video) => <VideoCard key={video.id} video={video} />)
        ) : (
          <article className="empty-state">
            <h3>검색 결과가 없습니다</h3>
            <p>다른 키워드를 입력하거나 정렬 기준을 바꿔보세요.</p>
          </article>
        )}
      </section>
    </main>
  );
}

function SummaryCard({ title, value }: { title: string; value: string }) {
  return (
    <article className="summary-card">
      <h3>{title}</h3>
      <p>{value}</p>
    </article>
  );
}

function VideoCard({ video }: { video: VideoItem }) {
  return (
    <article className="video-card">
      <a href={video.url} target="_blank" rel="noopener noreferrer" className="thumb-link">
        <Image
          src={video.thumbnail}
          alt={video.titleKo ?? video.title}
          fill
          sizes="(max-width: 950px) 100vw, 42vw"
          loading="lazy"
          unoptimized
          style={{ objectFit: "cover" }}
        />
      </a>
      <div className="video-body">
        <div className="video-topline">
          <span className="rank">#{video.rank}</span>
          <span className="reason">{video.reasonKo}</span>
        </div>
        <a href={video.url} target="_blank" rel="noopener noreferrer" className="video-title">
          {video.titleKo ?? video.title}
        </a>
        {video.summaryKo ? <p className="video-summary">{video.summaryKo}</p> : null}
        <p className="video-channel">
          {video.channelTitle}
          {video.channelVerified ? " · 공식 인증" : ""}
        </p>
        <div className="video-meta">
          <span>조회수 {formatViews(video.views)}</span>
          <span>{formatDate(video.publishedAt)}</span>
          <span>{formatDuration(video.durationSec)}</span>
          <span>{video.language === "ko" ? "한국어/한글" : "해외 영상"}</span>
        </div>
      </div>
    </article>
  );
}
