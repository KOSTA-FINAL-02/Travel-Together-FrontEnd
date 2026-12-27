@AGENTS.md

# Travel Together 프론트엔드 지침서

프론트엔드 팀원과 Claude가 함께 따르는 규칙이다. 결정이 바뀌면 이 문서도 함께 고친다.

## 1. 프로젝트 구조

- Expo SDK 58 / React Native / Expo Router / TypeScript. 패키지 매니저는 `npm`이다.
- 디자인: [Figma](https://www.figma.com/design/IidEnC2wyVDdpjCSva6K1Z/Untitled?node-id=369-5027) / 기획: [Notion](https://app.notion.com/p/Travel-Together-4332d35b0a3d8041963ade27c476bb8c)
- 디자인은 라이트 모드만 있다. 피그마 하단 바의 커뮤니티는 아직 기능이 없으므로 만들지 않는다. 하단 탭은 홈·여행·지도·마이페이지다.

```
src/
  app/          라우트 전용 (화면과 _layout.tsx만)
  components/   공통 컴포넌트
    <도메인>/   한 도메인에서만 쓰는 컴포넌트 (components/<도메인>/)
  constants/    theme.ts (색상·간격·모서리·글자 크기)
  api/          client.ts, query-client.ts, 도메인별 API 함수 (api/<도메인>.ts)
  stores/       Zustand store (stores/<대상>-store.ts)
  types/        도메인별 타입 (types/<도메인>.ts)
  hooks/        공통 훅
```

`api`, `types`, `hooks`에는 도메인별 빈 파일을 미리 만들어 두었다. 화면은 `src/app`의 라우트 파일에 직접 작성한다. `components/<도메인>/`은 전용 컴포넌트가 처음 생길 때 만든다.

도메인 이름은 백엔드 패키지와 맞춘다.

| 도메인         | 내용                                       | 주요 라우트                                                                     |
| -------------- | ------------------------------------------ | ------------------------------------------------------------------------------- |
| `member`       | 로그인, 회원가입, 마이페이지               | `(auth)/*`, `(tabs)/my`, `profile/edit`, `profile/blocks`                       |
| `trip`         | 홈, 여행 목록, 모임 생성, 초대, 날짜, 상세 | `(tabs)/index`, `(tabs)/trips`, `trips/new`, `invite/[code]`, `dates`, `detail` |
| `course`       | 일차별 코스, 일정 편집                     | `course`, `course/edit`, `course/add`                                           |
| `place`        | 장소 상세, 검색, 리뷰, 북마크              | `places/[placeId]`                                                              |
| `expense`      | 예산, 지출, 정산                           | `expenses`, `expenses/new`, `expenses/settle`                                   |
| `chat`         | 모임 채팅, AI 챗봇                         | `chat`, `chatbot`                                                               |
| `vote`         | 투표                                       | `votes`                                                                         |
| `notification` | 푸시 알림, 홈 알림 목록                    | `(tabs)/index`                                                                  |
| `report`       | 후기·채팅·AI 답변 신고                     | (하단 창 `components/report-sheet.tsx`)                                         |

## 2. 도메인 간 규칙

- 다른 도메인의 데이터가 필요하면 그 도메인의 `api/<도메인>.ts` 함수를 호출한다. 다른 곳에서 같은 요청을 다시 만들지 않는다.
- 다른 도메인의 `components/<도메인>/` 컴포넌트를 import하지 않는다. 함께 쓰게 되면 `components/` 바로 아래로 옮긴다.
- 화면과 컴포넌트에서 `fetch`를 직접 호출하지 않는다. `api/`를 거친다.

## 3. Git 규칙

### 3.1 브랜치 전략

- `main`: 배포용. 직접 커밋·푸시하지 않는다.
- `develop`: 통합용. 직접 커밋·푸시하지 않는다. 작업 브랜치는 `develop`에서 따고, PR로 `develop`에 합친다.
- `develop` → `main`은 배포·발표 시점에 PR로 합친다.

### 3.2 브랜치 이름

- 형식: `할일/목적어` (목적어는 kebab-case)
- 할일은 커밋 type과 같은 단어를 쓴다. 단, 새 기능은 `feature/`로 쓴다.
- 예: `feature/main-page`, `refactor/main-page`, `bug/expense-split`

### 3.3 커밋 메시지

- 형식: `이모지 type: 한글 요약`. 예: `✨ feat: 카카오 로그인 추가`, `📝 docs: README 문서 작성`

| Type     | 이모지 | 설명                                             | 예시                                                  |
| -------- | ------ | ------------------------------------------------ | ----------------------------------------------------- |
| init     | 🎉     | 초기 프로젝트 설정                               | `🎉 init: 프로젝트 초기 설정`                         |
| feat     | ✨     | 새로운 기능 추가 / 기존 기능의 주요 변경         | `✨ feat: 음악 추천 기능 추가`                        |
| remove   | 🔥     | 코드나 파일 삭제                                 | `🔥 remove: 사용하지 않는 이미지 파일 삭제`           |
| bug      | 🐛     | 버그 수정                                        | `🐛 bug: 추천 결과 중복 문제 수정`                    |
| typo     | ✏️     | 오타 수정 (코드 또는 문서)                       | `✏️ typo: 주석 오타 수정`                             |
| docs     | 📝     | 문서 수정 (README 등)                            | `📝 docs: README에 프로젝트 정보 추가`                |
| style    | 💄     | CSS, UI 관련 수정 (기능 변경 없이 스타일만 변경) | `💄 style: 버튼 색상 변경`                            |
| refactor | ♻️     | 코드 리팩토링 (동작 변화 없음)                   | `♻️ refactor: 조건문 구조 개선`                       |
| test     | 🧪     | 테스트 코드 추가, 수정, 삭제                     | `🧪 test: 추천 기능 단위 테스트 추가`                 |
| assets   | 🍱     | 이미지, 아이콘 등 에셋 파일 추가                 | `🍱 assets: 캐릭터 이미지 추가`                       |
| chore    | 🐳     | 기타 설정 작업 (패키지 설정, 환경 설정 등)       | `🐳 chore: tsconfig 경로 수정`                        |
| logic    | 👔     | 비즈니스 로직 수정                               | `👔 logic: 정산 금액 계산 방식 변경`                  |
| merge    | 🔀     | 브랜치 병합                                      | `🔀 merge: develop 브랜치 병합`                       |
| comment  | 💬     | 코드에 주석 추가 또는 변경                       | `💬 comment: fetch 함수에 주석 추가`                  |
| rename   | 🚚     | 파일명, 폴더명 변경                              | `🚚 rename: components 폴더명을 ui-components로 변경` |
| deploy   | 🚀     | 배포                                             | `🚀 deploy: 배포`                                     |

### 3.4 이슈

- 제목에 구현 내용을 쓴다. 예: `인덱스 페이지 UI 수정`

### 3.5 PR

- 제목은 커밋 메시지 형식으로 쓴다. 예: `✨ feat: 카카오 로그인 추가`
- 본문은 레포의 PR 템플릿을 채운다. 관련 이슈는 `resolves #번호`로 연결한다.
- 팀원 1명이 승인한 뒤 **Merge commit**으로 합친다.
- 병합한 작업 브랜치는 삭제한다.

### 3.6 브랜치 운영

- 작업을 시작하기 전에 `develop`을 최신으로 받는다.
- 충돌은 작업 브랜치에서 해결한다. `develop`을 작업 브랜치에 merge해서 풀고, 강제 푸시는 하지 않는다.

## 4. 코드 컨벤션

### 4.1 네이밍

| 대상            | 규칙                                              | 예                                     |
| --------------- | ------------------------------------------------- | -------------------------------------- |
| 파일·폴더       | kebab-case                                        | `trip-card.tsx`, `use-trips.ts`        |
| 컴포넌트        | PascalCase                                        | `TripCard`                             |
| 화면 컴포넌트   | PascalCase + `Screen`                             | `CourseScreen`                         |
| 훅              | `use` + 대상                                      | `useTrips()`                           |
| store 훅        | `use{대상}Store`                                  | `useAuthStore`                         |
| 타입            | PascalCase                                        | `TripMember`                           |
| 요청·응답 타입  | `{동작}{대상}Request/Response`                    | `CreateTripRequest`, `GetTripResponse` |
| API 함수        | `get / create / update / delete + 대상`           | `getTrips()`, `createTrip()`           |
| 이벤트          | props는 `on~`, 처리 함수는 `handle~`              | `onPress`, `handleSubmit`              |
| boolean         | `is / has / can` 접두사                           | `isLoading`, `hasError`                |
| 상수            | UPPER_SNAKE (테마 객체는 `Colors`처럼 PascalCase) | `MAX_MEMBER_COUNT`                     |
| 라우트 파라미터 | camelCase                                         | `[tripId]`, `[placeId]`                |
| 변수·필드       | camelCase, 약어 피하기                            | `tripId` (`tId` ✗)                     |

### 4.2 포맷

- Prettier(`prettier.config.mjs`)와 ESLint(`eslint.config.js`)를 따른다. 들여쓰기는 공백 2칸, 한 줄은 80자, 작은따옴표(JSX 속성은 큰따옴표)다.
- VS Code는 저장할 때 자동 포맷한다. import 순서는 편집기에 맡긴다.
- 커밋 전에 `npm run format`, `npm run lint`, `npm run typecheck`를 실행한다.

### 4.3 TypeScript

- `strict` 모드를 유지한다. `any`를 쓰지 않는다. 모르는 값은 `unknown`으로 받아 좁힌다.
- 객체 타입은 `type`으로 선언한다.
- `enum` 대신 문자열 유니언을 쓴다. 값은 서버와 같은 UPPER_SNAKE다. 예: `type MemberRole = 'HOST' | 'MEMBER'`
- `src/` 안의 파일은 상대 경로 대신 `@/`로 import한다.

### 4.4 컴포넌트

- 함수 선언문으로 만든다. props 타입은 `{컴포넌트명}Props`로 같은 파일에 둔다.
- 공통·도메인 컴포넌트는 named export, `src/app`의 화면은 default export를 쓴다.
- 한 파일에는 export하는 컴포넌트를 하나만 둔다.
- 화면은 라우트 파일에 작성한다. 길어지면 일부를 `components/<도메인>/`의 컴포넌트로 나눈다.
- 컴포넌트 안에서 다른 컴포넌트를 선언하지 않는다.
- React Compiler를 쓰므로 `useMemo`, `useCallback`, `memo`는 문제를 확인한 뒤에만 넣는다.
- 긴 목록은 `ScrollView` + `map` 대신 `FlatList`를 쓴다.

### 4.5 스타일

- `StyleSheet.create`를 쓰고 파일 맨 아래에 둔다. 인라인 스타일 객체는 쓰지 않는다.
- 색상·간격·모서리·글자 크기는 `@/constants/theme` 값을 쓰고, 색상 코드나 간격 숫자를 직접 적지 않는다.
- 글자는 `react-native`의 `Text` 대신 `components/app-text.tsx`의 `AppText`를 쓴다. 기본 글꼴은 Pretendard(가변 폰트)이고, 굵기는 `fontWeight`로 지정한다.
- 아이콘은 `lucide-react-native`의 컴포넌트를 쓴다(이름은 [Lucide](https://lucide.dev/icons/)에서 찾는다). 색과 크기는 `color`, `size`로 지정하고, 피그마에서 아이콘을 내보내지 않는다.
- 버튼과 입력창은 `components/button.tsx`, `components/input.tsx`를 먼저 쓴다.
- 누르는 버튼·카드·칩은 `components/pressable-scale.tsx`의 `PressableScale`을 쓴다. 아이콘만 있는 버튼과 너비를 채우는 목록 줄은 `feedback="fade"`로 쓴다.
- 하단 창은 `components/bottom-sheet.tsx`(취소·확인 버튼이 있으면 `form-sheet.tsx`)로 만든다. 창 안의 닫기 버튼은 `onClose` 대신 넘겨받은 `close`를 불러야 내려가는 움직임이 보인다.
- 화면의 첫 로딩은 스피너 대신 `LoadingScreen`과 `Skeleton`으로 자리를 보여 준다.
- 애니메이션 시간과 곡선은 `theme.ts`의 `Motion`을 쓰고, `useReducedMotion()`이 `true`면 이동과 크기 변화를 뺀다.
- 작은 플랫폼 차이는 `Platform.select`, 큰 차이는 `.ios.tsx` / `.android.tsx` 파일로 나눈다.
- 안전 영역은 `react-native-safe-area-context`를 쓴다.
- `Link asChild`의 자식에는 함수형 `style`이 전달되지 않는다. 누름 효과는 `button.tsx`처럼 안쪽 `View`에 적용한다.

### 4.6 라우팅

- 화면 이동은 `expo-router`의 `Link`, `router`를 쓴다. `@react-navigation/*`를 직접 import하지 않는다.
- 로그인이 필요한 화면(여행 생성·상세 등)으로 가는 버튼과 카드는 `Link` 대신 `hooks/use-login-guard.ts`의 `useLoginGuard()`로 이동한다. 로그인하지 않았으면 안내 팝업이 뜬다. 탭 4개와 로그인·회원가입을 뺀 화면은 `src/app/_layout.tsx`의 `Stack.Protected`로도 막혀 있어, 가드 없이 이동하면 아무 반응 없이 무시된다.
- 파라미터가 있는 경로는 객체로 쓴다. 예: `{ pathname: '/trips/[tripId]/course', params: { tripId } }`
- 스택 화면을 추가하면 `src/app/_layout.tsx`에 헤더 제목을 등록한다.

### 4.7 API 연동

- 서버 주소는 `EXPO_PUBLIC_API_URL`, 경로는 `/api/v1/{복수 명사}`다.
- 모든 응답은 `{ code, message, data }`로 온다. `api/client.ts`에서 공통으로 풀고 호출하는 쪽에는 `data`를 돌려준다.
- 실패는 `code`(HTTP 상태 + 2자리 순번, 예: `40400`)를 담은 에러 하나로 던진다. 메시지 문자열로 분기하지 않는다.
- JSON 필드는 서버가 snake_case로 주고받는다. 요청·응답 타입의 필드는 **서버 그대로 snake_case**로 적고(`trip_name`), 그 밖의 코드는 camelCase를 쓴다.
- 요청은 `api/client.ts`의 `request()`를 쓴다. 실패하면 `ApiError`를 던진다.
- 화면에서는 로딩·에러·빈 목록 상태를 모두 처리한다.

### 4.8 상태 관리

| 데이터                                                         | 담당           |
| -------------------------------------------------------------- | -------------- |
| 서버에서 온 것 (여행, 코스, 지출, 투표 등)                     | TanStack Query |
| 여러 화면이 함께 쓰는 앱 값 (로그인 토큰, 모임 생성 중 입력값) | Zustand        |
| 한 화면에서만 쓰는 값                                          | `useState`     |

- **서버 데이터를 Zustand store에 복사하지 않는다.**
- 조회는 `useQuery`, 생성·수정·삭제는 `useMutation`을 쓰고, 성공하면 관련 쿼리를 `invalidateQueries`로 갱신한다.
- `queryKey`는 `[도메인, ...]`으로 시작한다. 예: `['trip', tripId]`, `['expense', 'list', tripId]`
- 조회·변경 훅은 `hooks/use-<대상>.ts`에 두고, 그 안에서 `api/<도메인>.ts` 함수를 호출한다.
- store는 대상별로 파일을 나눈다. 값을 꺼낼 때는 필요한 것만 고른다. 예: `useAuthStore(state => state.accessToken)`
- 로그아웃할 때는 `clearAuth()`만 호출한다. 토큰이 지워지면 `api/query-client.ts`가 `queryClient.clear()`를 함께 실행한다. 화면의 로그아웃 버튼은 서버의 리프레시 토큰도 지우는 `useLogout()`을 쓴다.
- 액세스 토큰은 1시간, 리프레시 토큰은 14일 유효하다. 서버가 401(`40101`)을 주면 `request()`가 `refreshAuth()`로 두 토큰을 재발급받아 한 번 다시 보내고, 리프레시 토큰도 무효(`40103`)이면 로그아웃시킨다. 리프레시 토큰은 한 번만 쓸 수 있으므로 재발급은 `refreshAuth()`로만 한다.
- 토큰은 로그인 중에도 바뀐다. 요청 중에 계정이 바뀌었는지는 `accessToken`이 아니라 `memberId`로 비교한다.
- 로그인 토큰은 자동 로그인을 켠 경우에만 `expo-secure-store`에 저장한다(`stores/auth-store.ts`). 웹은 안전한 저장소가 없어 토큰을 저장하지 않으므로 자동 로그인과 이메일 기억하기를 지원하지 않는다(`stores/secure-storage.ts`). 저장·삭제는 `auth-store`의 `setAuth()`/`clearAuth()`가 순서를 지켜 끝까지 처리하고 결과를 돌려준다. 앱을 열 때 저장된 값을 읽어 깨졌거나 리프레시 토큰이 없는 기록은 버리고, 다 읽은 뒤에 화면을 보여준다(`hooks/use-stores-hydrated.ts`).
- 카카오 로그인은 `@react-native-kakao`로 받은 카카오 액세스 토큰을 `POST /members/login/kakao`에 보낸다. 항상 자동 로그인으로 저장하고, 로그아웃은 우리 토큰만 지운다. Expo Go에는 SDK가 없으므로 `api/kakao-sdk.ts`에서 버튼을 누를 때만 불러온다. 다른 파일에서 `@react-native-kakao/*`를 import하지 않는다.
- Apple 로그인은 iOS 에서만 보인다. `api/apple-sdk.ts`로 받은 인증 코드를 `POST /members/login/apple`에 보내고, 서버가 Apple에 확인한다. 이름은 Apple이 처음 로그인할 때만 준다. 카카오처럼 항상 자동 로그인으로 저장하고, 탈퇴하면 서버가 Apple 연결을 끊는다. 개발 빌드가 필요하다(Expo Go는 번들 ID가 달라 서버가 거절한다).
- 차단한 회원의 후기와 채팅은 서버가 거르지 않는다. 회원이 쓴 글을 보여 주는 화면은 `hooks/use-block.ts`의 `useBlockedMembers()`로 숨기고, 신고·차단 메뉴는 `hooks/use-report.ts`의 `useReportMenu()`로 연다.
- 푸시는 `expo-notifications`를 쓰고, `api/push-sdk.ts`에서만 불러온다. 다른 파일에서 import하지 않는다. 웹과 Expo Go에서는 푸시를 받지 않는다.
- 푸시 토큰은 로그인 후, 앱을 켤 때, 비밀번호 변경 후에 `registerPushToken()`으로 등록한다. 알림 권한도 이때 한 번만 묻는다. 로그아웃해도 토큰을 지우지 않으므로 푸시가 계속 오고, 로그아웃 상태에서 누르면 로그인 화면을 연다.
- 알림이나 푸시를 눌러 여는 화면은 `hooks/use-notification.ts`의 `getNotificationHref()`에서 정한다. 알림 종류를 추가하면 `types/notification.ts`, `api/push-sdk.ts`와 함께 고친다.
- 서버 에러 코드는 `api/error-code.ts`의 `ErrorCode`를 쓰고, 숫자를 화면에 직접 적지 않는다.

### 4.9 테스트

- 테스트 도구는 아직 없다. 도입하면 대상 파일 옆에 `{대상}.test.ts(x)`로 둔다.
- 지금은 iOS·Android에서 직접 실행해 확인하고 PR에 적는다.

## 5. 패키지·환경 변수

### 5.1 패키지

- 설치는 `npx expo install <패키지>`를 쓴다.
- 네이티브 코드가 있는 라이브러리(지도, 카카오 SDK 등)는 개발 빌드가 필요하므로 팀에 먼저 공유한다.
- 개발 빌드는 `npx expo run:android`, `npx expo run:ios`로 만든다. 네이티브 라이브러리나 앱 설정, 카카오 앱 키를 바꾸면 `npx expo prebuild --clean`을 먼저 실행한다. 이때 `package.json`의 스크립트가 바뀌면 되돌린다.
- `ios/`, `android/` 폴더는 직접 만들거나 고치지 않는다. 네이티브 설정은 `app.json`과 config plugin으로 한다. 환경 변수가 필요한 플러그인(카카오)은 `app.config.ts`에서 더한다.

### 5.2 환경 변수

- 로컬 값은 `.env.local`에 둔다. `.env`, `.env.local`은 커밋하지 않는다.
- `EXPO_PUBLIC_` 값은 앱에 그대로 노출된다. **비밀 값(LLM·TourAPI·기상청 키, REST API 키 등)은 앱에 넣지 않고 백엔드에 둔다.**
- 새 키를 추가하면 `.env.example`에 키 이름을 추가한다. 로컬 서버 주소처럼 비밀이 아닌 기본값만 함께 적는다.

## 6. 아직 정하지 않은 것

정해지면 위 해당 항목에 적는다.

- 지도 연동 방식
