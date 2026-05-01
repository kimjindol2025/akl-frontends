# AKL Suite — 로드맵

> **Last updated**: 2026-05-01
> **Stack**: Next.js 14 (프론트) + FreeLang v11 (백엔드) + KimDB (DB)
> **Auth**: akl-api (포트 39000) — 공통 SSO cookie (`akl_token`, Domain=`.akl.kr`)

---

## 📦 전체 포트 맵

```
공용 인프라
  39000  akl-api         공통 인증/IAM (JWT + SSO cookie)
  40000  kimdb            KimDB append-only HTTP DB

업무/비즈니스 (17개)
  38001  akl-storage      39001  파일 스토리지
  38002  akl-admin        39002  관리자 대시보드
  38004  akl-notify       39004  알림
  38005  akl-analytics    39005  분석
  38006  akl-audit        39006  감사 로그
  38010  akl-crm          39010  CRM
  38012  akl-estimate     39012  견적서
  38013  akl-accounting   39013  회계
  38014  akl-inventory    39014  재고관리
  38015  akl-hr           39015  인사관리
  38016  akl-project      39016  프로젝트
  38020  akl-shop         39020  쇼핑몰
  38021  akl-community    39021  커뮤니티
  38023  akl-support      39023  고객지원
  38024  akl-client       39024  클라이언트
  38025  akl-partner      39025  파트너
  38026  akl-account      39026  계정관리

개인 생산성 (9개 — 신규)
  38030  akl-note         39030  📝 메모/노트
  38031  akl-calendar     39031  📅 캘린더/할일
  38032  akl-mail         39032  📧 메일 (IMAP 클라이언트)
  38033  akl-budget       39033  💰 가계부
  38034  akl-journal      39034  📔 일기/저널
  38035  akl-bookmark     39035  🔖 북마크/스크랩
  38036  akl-wiki         39036  🧠 위키/지식관리
  38037  akl-timetrack    39037  ⏱️  시간 추적
  38038  akl-habit        39038  🏃 습관/루틴
```

---

## ✅ 업무/비즈니스 — 현황 (17개)

| 앱 | 포트 | 상태 | 비고 |
|---|---|---|---|
| akl-storage | 38001 | 🟢 운영 중 | 파일 업로드/다운로드, Windows 탐색기 UI |
| akl-admin | 38002 | 🟡 기본 구현 | |
| akl-notify | 38004 | 🟡 기본 구현 | |
| akl-analytics | 38005 | 🟡 기본 구현 | |
| akl-audit | 38006 | 🟡 기본 구현 | |
| akl-crm | 38010 | 🟡 기본 구현 | |
| akl-estimate | 38012 | 🟡 기본 구현 | 견적서 작성 |
| akl-accounting | 38013 | 🟡 기본 구현 | |
| akl-inventory | 38014 | 🟡 기본 구현 | |
| akl-hr | 38015 | 🟡 기본 구현 | |
| akl-project | 38016 | 🟡 기본 구현 | |
| akl-shop | 38020 | 🟡 기본 구현 | |
| akl-community | 38021 | 🟡 기본 구현 | |
| akl-support | 38023 | 🟡 기본 구현 | |
| akl-client | 38024 | 🟡 기본 구현 | |
| akl-partner | 38025 | 🟡 기본 구현 | |
| akl-account | 38026 | 🟡 기본 구현 | |

> 🟢 운영 중 (완성도 높음) / 🟡 기본 구현 (로그인+CRUD) / 🔴 미구현

---

## 🆕 개인 생산성 — 로드맵 (9개)

### 우선순위 순서 (복잡도 낮은 순)

| 순위 | 앱 | 포트 | 상태 | 주요 기능 | 복잡도 |
|---|---|---|---|---|---|
| 1 | 📝 akl-note | 38030 / 39030 | 🔴 미구현 | 마크다운 메모, 태그, 검색 | ★ |
| 2 | 🔖 akl-bookmark | 38035 / 39035 | 🔴 미구현 | URL 저장, 태그, 폴더, 미리보기 | ★ |
| 3 | 🏃 akl-habit | 38038 / 39038 | 🔴 미구현 | 습관 등록, 일일 체크, 스트릭 | ★★ |
| 4 | 💰 akl-budget | 38033 / 39033 | 🔴 미구현 | 수입/지출 입력, 카테고리, 월별 집계 | ★★ |
| 5 | 📔 akl-journal | 38034 / 39034 | 🔴 미구현 | 날짜별 일기, 감정 태그, 캘린더 뷰 | ★★ |
| 6 | ⏱️ akl-timetrack | 38037 / 39037 | 🔴 미구현 | 프로젝트별 타이머, 일별/주별 리포트 | ★★ |
| 7 | 🧠 akl-wiki | 38036 / 39036 | 🔴 미구현 | 마크다운 페이지, 내부 링크, 트리 | ★★★ |
| 8 | 📅 akl-calendar | 38031 / 39031 | 🔴 미구현 | 월/주/일 뷰, 할일, 반복 일정 | ★★★ |
| 9 | 📧 akl-mail | 38032 / 39032 | 🔴 미구현 | IMAP 연동, 받은메일함, 작성/발송 | ★★★★ |

---

## 🏗️ 공통 아키텍처

```
Browser
  └─ HTTPS (*.akl.kr)
       └─ nginx
            └─ Next.js 14 App Router (38xxx)
                 ├─ /app/api/auth/*        → akl-api :39000
                 ├─ /app/api/{svc}/[...path] → FreeLang backend :39xxx
                 └─ /app/(pages)           → SSO AuthGuard (akl_token cookie)
```

**공통 컴포넌트** (`/shared/`)
- `LoginPage.tsx` — 로그인 + 회원가입 탭
- `Sidebar.tsx` — 네비게이션
- `auth.ts` — login / logout / getMe

**백엔드 패턴** (FreeLang v11)
- KimDB append-only → dedupe로 최신 상태 조회
- JWT: `userId@exp@sig` 형식, 7일 만료
- 모든 엔드포인트 Bearer token 인증

---

## 📋 완료된 공통 작업

- [x] SSO 쿠키 (`akl_token`, Domain=`.akl.kr`) 전체 앱 적용
- [x] 로그인 페이지 테스트 계정 표시
- [x] 로그인 + 회원가입 탭 (17개 앱)
- [x] nginx `*.akl.kr` SSL 인증서 (`/etc/letsencrypt/live/akl.kr/`)
- [x] AuthGuard 쿠키 기반 인증 (17개 앱)
- [x] 프록시 Cookie→Bearer 변환 (17개 앱)
- [x] akl-storage Windows 탐색기 UI (반응형)
- [x] 253 서버 sshfs 마운트 (`/home/kimjin/mnt/253`)

---

## 🏠 통합 허브 (me.akl.kr)

> **목적**: 9개 개인 앱 + 17개 업무 앱의 "오늘의 한눈" 대시보드  
> **포트**: 프론트 `38050` / 백엔드 `39050` (akl-me)  
> **서브도메인**: `me.akl.kr`

### 화면 구성

```
┌─────────────────────────────────────────────────┐
│  🏠 me.akl.kr — 김진돌님의 오늘                 │
├─────────────────────────────────────────────────┤
│ [📅 오늘 일정 3건]  [✅ 할일 5/12]              │
│ [📝 최근 노트]      [📧 안 읽은 메일 2]         │
│ [💰 이번주 지출]    [🏃 스트릭 12일]            │
│ [⏱️ 오늘 작업 4h]   [📔 어제 일기 작성]         │
│ [🔖 새 북마크 3]    [🧠 위키 즐겨찾기]          │
├─────────────────────────────────────────────────┤
│  🔍 통합 검색 — 모든 앱 가로지르기              │
└─────────────────────────────────────────────────┘
```

### 기능

1. **위젯 카드** — 각 앱의 핵심 요약 (클릭 시 해당 앱으로 이동)
2. **통합 검색** — `note + journal + wiki + bookmark` 한 번에
3. **퀵 입력** — 메모/할일/지출 즉시 추가 (앱 진입 없이)
4. **업무 카드** — 미결재 결재함, 새 티켓, 알림 카운트 등 17개 앱 요약 옵션
5. **위젯 커스터마이징** — 사용자가 보고 싶은 카드 선택/순서

### 백엔드 (akl-me)

```
GET /api/dashboard          — 모든 앱 요약 한번에 (병렬 fetch)
POST /api/search?q=         — 통합 전문 검색
GET /api/widgets             — 사용자 위젯 설정
PUT /api/widgets             — 위젯 설정 저장
```

### 구현 우선순위

- **Phase 1** (akl-note 직후): note + bookmark + habit 카드만
- **Phase 2**: budget + journal + timetrack 추가
- **Phase 3**: calendar + wiki + mail 추가
- **Phase 4**: 통합 검색, 퀵 입력, 위젯 커스터마이징

---

## 🌐 도메인 구조 (정리)

```
*.akl.kr (와일드카드 SSL)
├─ akl.kr / www.akl.kr           — 메인 랜딩
├─ login.akl.kr (또는 api.akl.kr) — 통합 로그인
├─ me.akl.kr                     — 개인 통합 허브
│
├─ note.akl.kr ~ habit.akl.kr    — 개인 앱 9개
└─ accounting.akl.kr ~ partner.akl.kr — 업무 앱 17개
```
