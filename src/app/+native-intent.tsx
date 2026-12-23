/**
 * 앱 밖에서 들어온 주소를 화면 경로로 바꿉니다.
 * 카카오톡 공유 메시지의 버튼은 kakao{앱 키}://kakaolink?code=... 로 앱을 엽니다.
 */
export function redirectSystemPath({ path }: { path: string }) {
  if (!/^kakao[0-9a-z]+:\/\/kakaolink(?=[/?#]|$)/i.test(path)) return path;
  const code = /[?&]code=([A-Z0-9]+)(?=[&#]|$)/i.exec(path)?.[1];
  return code ? `/invite/${code}` : '/';
}
