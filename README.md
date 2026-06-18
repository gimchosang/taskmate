# 📚 TaskMate — 대학생 과제 관리 서비스

대학생이 여러 과목의 **과제·퀴즈·시험 일정**을 한곳에서 관리하도록 돕는 웹앱입니다.
SW 프로그래밍의 기초 · 바이브코딩 기말 과제로 제작되었습니다.

> **데모로 바로 보기:** 첫 화면에서 **🚀 데모 계정으로 둘러보기** 버튼을 누르면
> 샘플 과목·과제가 채워진 상태로 모든 기능을 미리 볼 수 있습니다.

---

## ✨ 주요 기능

| 기능 | 설명 |
|---|---|
| 🔐 회원가입 / 로그인 | 학번·이름·이메일·비밀번호 기반 가입 및 로그인 (PRD 3-1) |
| 📖 수강 과목 관리 | 과목명·교수명·강의 시간·색상 등록 / 수정 / 삭제 (PRD 3-2) |
| ✅ 과제 관리 | 과제 등록·수정·삭제, 과목별 필터, 마감 임박/중요도순 정렬, 완료 체크 (PRD 3-3) |
| 📅 캘린더 | FullCalendar로 마감 일정 시각화, 상태별 색상 구분 (PRD 3-5) |
| 🔔 D-Day 알림 | 마감 임박(D-3 이내) 과제 알림, 브라우저 알림 옵션 (PRD 3-6) |
| 📊 학업 통계 | 완료율·과목별 진행률·중요도 분포 차트 + 성실도 피드백 (PRD 3-7) |
| 📱 반응형 | PC·모바일 어디서나 동일한 사용 경험 |

**상태별 색상 규칙** (PRD 반영)
- 🔴 마감 임박(D-3 이내·미완료): `#dc2626`
- 🟡 진행 중(D-3 초과·미완료): `#d97706`
- 🟢 완료: `#16a34a`

---

## 🛠 기술 스택

- **프론트엔드:** HTML5, CSS3(미디어 쿼리 반응형), JavaScript (외부 빌드 도구 없음)
- **라이브러리:** [FullCalendar](https://fullcalendar.io/) (캘린더), [Chart.js](https://www.chartjs.org/) (통계 차트) — CDN 사용
- **데이터 저장:** 브라우저 `localStorage`
  - 서버/DB 없이 동작하도록 PRD의 SQLite 역할을 `localStorage`가 대신합니다.
  - 데이터는 **사용한 브라우저에만** 저장됩니다(다른 기기/브라우저와 동기화되지 않음).
  - 실제 상용 서비스에서는 PRD대로 Flask + SQLite 백엔드로 확장할 수 있습니다.

---

## 💻 로컬에서 실행하기

별도 설치가 필요 없습니다. `index.html` 파일을 **더블클릭**하면 브라우저에서 바로 열립니다.

---

## 🚀 GitHub Pages로 배포하기 (무료 인터넷 주소 만들기)

### 방법 A. 웹 업로드 (가장 쉬움, 추천)

1. [github.com](https://github.com) 가입 후 로그인
2. 오른쪽 위 **`+` → New repository** 클릭
3. **Repository name** 에 `taskmate` 입력 → **Public** 선택 → **Create repository**
4. 새 저장소 화면에서 **uploading an existing file** 링크 클릭
5. 이 폴더 안의 **`index.html`, `css` 폴더, `js` 폴더, `README.md`** 를 한꺼번에 끌어다 놓기(drag & drop)
   > ⚠️ `taskmate` 폴더째로 올리지 말고, **폴더 안의 내용물**을 올려야 `index.html`이 저장소 맨 위에 옵니다.
6. 아래 **Commit changes** 버튼 클릭
7. 상단 **Settings → 왼쪽 메뉴 Pages** 이동
8. **Source** 를 `Deploy from a branch`, **Branch** 를 `main` / `/(root)` 로 선택 → **Save**
9. 1~2분 뒤 같은 Pages 화면에 나타나는 주소가 완성된 사이트입니다:
   `https://<내 깃허브아이디>.github.io/taskmate/`

→ **이 주소를 과제로 제출**하면 됩니다.

### 방법 B. git 명령어로 올리기 (이미 git 사용 중인 경우)

이 폴더에는 이미 git 저장소가 초기화되어 있고 첫 커밋이 되어 있습니다.
GitHub에서 빈 저장소(`taskmate`)를 만든 뒤, 그 저장소 주소로 아래만 실행하세요.

```bash
git remote add origin https://github.com/<내 깃허브아이디>/taskmate.git
git branch -M main
git push -u origin main
```

이후 GitHub의 **Settings → Pages** 에서 위 8~9번과 동일하게 설정합니다.

---

## 🔑 데모 계정

| 항목 | 값 |
|---|---|
| 학번 | `2024000000` |
| 비밀번호 | `demo` |

첫 화면의 **🚀 데모 계정으로 둘러보기** 버튼을 누르면 자동 로그인되며 샘플 데이터가 채워집니다.

---

## 📂 폴더 구조

```
taskmate/
├─ index.html          # 화면 구조
├─ css/
│  └─ styles.css       # 스타일 + 반응형
├─ js/
│  ├─ storage.js       # 데이터 계층(localStorage) + 공통 유틸
│  ├─ auth.js          # 회원가입 / 로그인 / 데모
│  ├─ subjects.js      # 수강 과목 관리
│  ├─ tasks.js         # 과제 관리(핵심)
│  ├─ calendar.js      # 캘린더 시각화
│  ├─ stats.js         # 학업 통계
│  ├─ dashboard.js     # 대시보드 + D-Day 알림
│  └─ app.js           # 라우팅 / 모달 / 초기화
└─ README.md
```
