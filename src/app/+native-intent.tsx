/**
 * 앱 밖에서 들어온 주소를 화면 경로로 바꿉니다.
 * 카카오톡 공유 메시지의 버튼은 kakao{앱 키}://kakaolink?code=... 로 앱을 엽니다.
 * 카카오 로그인에서 돌아오는 주소는 SDK 가 처리하지만 라우터에도 전달되므로,
 * 화면으로 열지 않고 무시합니다.
 */
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}) {
  if (!/^kakao[0-9a-z]+:\/\//i.test(path)) return path;
  const code = /:\/\/kakaolink\/?\?(?:[^#]*&)?code=([A-Z0-9]+)(?=[&#]|$)/i.exec(
    path,
  )?.[1];
  if (code) return `/invite/${code}`;
  // 앱이 켜져 있으면 null 로 지금 화면에 남고, 이 주소로 켜졌으면 홈을 엽니다.
  return initial ? '/' : null;
}
