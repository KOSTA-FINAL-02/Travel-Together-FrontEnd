/**
 * 피그마(Travel Together) 기준 디자인 토큰. 색상·간격은 직접 적지 말고 여기 값을 사용합니다.
 * 디자인이 라이트 모드만 있어 다크 모드는 지원하지 않습니다.
 */
export const Colors = {
  main: '#6BA8FF',
  blue: '#0088FF',
  background: '#F4F9FD',
  surface: '#FFFFFF',
  text: '#1F2937',
  textSecondary: '#5F6C79',
  border: '#BCC4C9',
  danger: '#E5484D',
  kakao: '#FEE500',
  /** 앱 이름, 강조 링크 */
  brand: '#1E6F8C',
  /** 알림 카드 배경 */
  highlight: '#E1F7FF',
  /** 카드 외곽선 */
  borderLight: '#DCE4E8',
  /** 달력: 일부만 가능한 날 */
  partial: '#CFE7EE',
  /** 아래는 피그마 로그인·회원가입 프레임의 색 */
  black: '#000000',
  textStrong: '#1C2B33',
  textLabel: '#3A4A54',
  textSub: '#566670',
  textHint: '#6B7A85',
  stroke: '#DCE9F3',
  errorText: '#E43F3F',
  kakaoText: '#191600',
  /** 채팅 투표 카드 안쪽, 진행 중 투표에서 고른 항목 */
  lightBlue: '#EAF3FF',
  /** 연한 배경 위 짙은 글자 */
  navy: '#1F3A56',
  /** 투표 마감 시간 배지 */
  deadline: '#FFF7B2',
  /** AI 비서의 제안 카드 */
  suggestion: '#FFF6D6',
  /** 사진이 없을 때의 자리 */
  imagePlaceholder: '#D9D9D9',
  heroSubtitle: '#E1F0F4',
  /** 지출 진행 막대의 채워진 부분 */
  progress: '#F4C542',
  /** 파란 카드 위 진행 막대의 빈 부분 */
  progressTrack: '#FFFFFF33',
  /** 정산 요약 카드 안 구분선 */
  settlementDivider: '#FFFFFF66',
  /** 목록 안 구분선 */
  divider: '#F0F0F0',
  /** 지도에서 고른 마커. main 파랑처럼 채도를 낮춘 부드러운 노랑 */
  mapSelected: '#F7C85C',
  /** 로고 지도의 땅 */
  mapLand: '#BFE3D1',
} as const;

/** 프로필 이미지가 없을 때 아바타 배경색. 회원마다 하나로 정해집니다. */
export const AvatarColors = [
  '#6BA8FF',
  '#F28B82',
  '#F4B942',
  '#5DBB8A',
  '#9B8AE6',
  '#E58AB6',
  '#4DB6C4',
  '#E5906B',
] as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = {
  xs: 5,
  sm: 8,
  md: 12,
  card: 16,
  lg: 20,
  pill: 50,
} as const;

/** 카카오(로그인·송금·공유)와 Apple 로그인 버튼의 높이. 로그인 버튼(Button lg)과 같고, 폴드처럼 넓은 화면에서도 그대로입니다. */
export const SOCIAL_BUTTON_HEIGHT = 50;

/** src/app/_layout.tsx 에서 불러오는 가변 폰트 이름 */
export const FontFamily = {
  base: 'Pretendard',
} as const;

export const FontSize = {
  xs: 12,
  sm: 13,
  body: 14,
  md: 15,
  title: 16,
  lg: 18,
  xl: 24,
  display: 26,
} as const;

export const Shadow = {
  card: '0px 1px 4px rgba(0, 0, 0, 0.08)',
} as const;

/**
 * 움직임의 시간(ms)과 곡선. 모든 애니메이션이 이 값을 씁니다.
 * 곡선은 cubic-bezier 값이라 cubicBezier(...)와 Easing.bezier(...)에 그대로 넘깁니다.
 */
export const Motion = {
  /** 누름 */
  press: 120,
  /** 칩 색, 작은 목록 */
  fast: 150,
  /** 탭 밑줄, 하단 탭 화면과 내용이 나타날 때, 창이 닫힐 때 */
  base: 200,
  /** 하단 창이 올라올 때 */
  sheet: 300,
  /** 여행 안 탭을 골라 화면이 옆으로 넘어갈 때 */
  tab: 450,
  /** 로딩 자리가 한 번 밝아지거나 어두워지는 시간 */
  pulse: 800,
  /** 처음에 빠르고 끝에서 부드럽게 멈춥니다. */
  easeOut: [0.23, 1, 0.32, 1],
  /** 화면 안에서 움직이거나 선이 그려질 때 */
  easeInOut: [0.77, 0, 0.175, 1],
  /** 화면 전체가 바뀔 때. 처음부터 확 바뀌지 않아 움직임이 눈에 보입니다. */
  easeSlide: [0.4, 0, 0.2, 1],
} as const;
