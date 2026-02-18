# InsightTube KR

AI, 코딩, 디자인, 창업, 기획, 마케팅 분야의 최신/인기 유튜브 영상을 한국어 UI로 탐색하는 큐레이션 플랫폼입니다.

## 핵심 기능

- 카테고리 6개(`AI`, `코딩`, `디자인`, `창업`, `기획`, `마케팅`)
- 카테고리별 20개 영상(총 120개)
- 추천순/최신순/조회수순 정렬
- 제목·채널·추천근거 검색
- 검증 채널/조회수/최신성 기반 추천 근거 표시

## 실행

```bash
npm install
npm run dev
```

## 데이터 갱신

`yt-dlp`를 사용해 최신 영상 데이터를 다시 수집합니다.

```bash
npm run fetch:videos
```

생성 파일: `src/data/videos.json`

## Gemini 한글화

`gemini-3-flash-preview`로 영상 제목/요약을 한국어로 보강합니다.

```bash
export GEMINI_API_KEY="YOUR_KEY"
export GEMINI_MODEL="gemini-3-flash-preview"
npm run enrich:gemini
```

## 빌드

```bash
npm run build
```

정적 결과물은 `out/` 디렉터리에 생성됩니다.

## Cloudflare Pages 배포

배포 전 로그인 확인:

```bash
npx wrangler whoami
```

배포:

```bash
npm run deploy:cf
```
