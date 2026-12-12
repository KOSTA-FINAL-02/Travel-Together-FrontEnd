# Travel-Together-FrontEnd

다같이 고민하는 여행플래너

## 폴더 구조

화면은 `src/app` 에 두고, 나머지는 역할별 폴더 안에서 도메인 단위로 나눕니다.

```
src/
├── app/            화면 (파일 하나가 화면 하나)
│   ├── (auth)/         로그인·회원가입
│   ├── (tabs)/         홈·여행·마이페이지
│   ├── profile/        회원정보 수정
│   ├── invite/         초대 승인
│   ├── places/         장소 상세
│   └── trips/          여행 생성·코스·지출·채팅·상세·날짜·투표
├── components/     공통 컴포넌트 (도메인 전용은 components/<도메인>/)
├── api/            서버 요청
├── types/          요청·응답 타입
├── hooks/          조회·변경 훅
├── stores/         전역 상태 (Zustand)
└── constants/      색상·간격·글자 크기 (theme.ts)
```

도메인은 백엔드 패키지와 같은 이름을 씁니다.

```
member/         회원 (로그인, 회원가입, 마이페이지)
expense/        지출·정산
trip/           여행·여행 멤버 (모임 생성, 초대, 날짜)
course/         코스·일정 편집
place/          장소·후기·북마크
chat/           채팅·AI 비서
vote/           투표
notification/   알림
```
