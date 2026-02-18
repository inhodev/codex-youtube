#!/usr/bin/env node

import { readFile, writeFile } from "node:fs/promises";
import { GoogleGenerativeAI } from "@google/generative-ai";

const DATA_FILE = "src/data/videos.json";
const MODEL = process.env.GEMINI_MODEL || "gemini-3-flash-preview";
const API_KEY = process.env.GEMINI_API_KEY;

function parseJsonResponse(text) {
  const trimmed = text.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    return JSON.parse(trimmed);
  }

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    return JSON.parse(fenced[1]);
  }

  const jsonLike = trimmed.match(/(\[[\s\S]*\]|\{[\s\S]*\})/);
  if (jsonLike?.[1]) {
    return JSON.parse(jsonLike[1]);
  }

  throw new Error("Gemini 응답에서 JSON을 파싱하지 못했습니다.");
}

function buildPrompt(categoryLabel, videos) {
  const payload = videos.map((video) => ({
    id: video.id,
    title: video.title,
    channelTitle: video.channelTitle,
    description: video.description,
    reasonKo: video.reasonKo,
  }));

  return [
    "너는 한국 사용자용 유튜브 큐레이션 에디터다.",
    `카테고리: ${categoryLabel}`,
    "아래 영상 목록을 보고 JSON 배열만 반환해라.",
    "규칙:",
    "- titleKo: 자연스러운 한국어 제목. 이미 한국어면 다듬기만 하고 유지.",
    "- summaryKo: 55자 이내 한 줄 요약.",
    "- JSON 외 다른 텍스트 금지.",
    '출력 스키마: [{"id":"", "titleKo":"", "summaryKo":""}]',
    "",
    JSON.stringify(payload),
  ].join("\n");
}

async function enrichCategory(model, categoryLabel, videos) {
  const prompt = buildPrompt(categoryLabel, videos);
  const result = await model.generateContent(prompt);
  const text = result.response.text();
  const parsed = parseJsonResponse(text);

  if (!Array.isArray(parsed)) {
    throw new Error(`${categoryLabel}: Gemini 응답이 배열이 아닙니다.`);
  }

  const map = new Map(
    parsed
      .filter((item) => item?.id && item?.titleKo && item?.summaryKo)
      .map((item) => [item.id, item]),
  );

  return videos.map((video) => {
    const enriched = map.get(video.id);
    if (!enriched) {
      return video;
    }
    return {
      ...video,
      titleKo: String(enriched.titleKo).trim(),
      summaryKo: String(enriched.summaryKo).trim(),
    };
  });
}

async function main() {
  if (!API_KEY) {
    throw new Error("GEMINI_API_KEY 환경 변수가 필요합니다.");
  }

  const source = await readFile(DATA_FILE, "utf8");
  const data = JSON.parse(source);

  const client = new GoogleGenerativeAI(API_KEY);
  const model = client.getGenerativeModel({
    model: MODEL,
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
    },
  });

  console.log(`Gemini 모델: ${MODEL}`);
  for (const category of data.categories) {
    process.stdout.write(`- ${category.labelKo} 한글화 중... `);
    const videos = data.videosByCategory[category.id];
    data.videosByCategory[category.id] = await enrichCategory(
      model,
      category.labelKo,
      videos,
    );
    console.log("완료");
  }

  data.generatedAt = new Date().toISOString();
  data.localization = {
    provider: "gemini",
    model: MODEL,
    locale: "ko-KR",
  };

  await writeFile(DATA_FILE, `${JSON.stringify(data, null, 2)}\n`, "utf8");
  console.log(`저장 완료: ${DATA_FILE}`);
}

main().catch((error) => {
  console.error("\nGemini 한글화 실패:", error.message);
  process.exitCode = 1;
});
