import type { ConfigContext, ExpoConfig } from 'expo/config';

const KAKAO_MAVEN_URL =
  'https://devrepo.kakao.com/nexus/content/groups/public/';

/**
 * app.json 에 카카오 로그인 설정을 더합니다.
 * 카카오 플러그인은 앱 키가 없으면 에러를 내므로, 키를 넣은 경우에만 더합니다.
 */
export default function createConfig({ config }: ConfigContext): ExpoConfig {
  const kakaoAppKey = process.env.EXPO_PUBLIC_KAKAO_NATIVE_APP_KEY;
  const plugins: NonNullable<ExpoConfig['plugins']> = [
    ...(config.plugins ?? []),
    // 카카오 SDK 는 카카오 저장소에서만 받을 수 있어, 키가 없어도 빌드에 필요합니다.
    [
      'expo-build-properties',
      { android: { extraMavenRepos: [KAKAO_MAVEN_URL] } },
    ],
  ];
  if (kakaoAppKey) {
    plugins.push([
      '@react-native-kakao/core',
      {
        nativeAppKey: kakaoAppKey,
        android: {
          authCodeHandlerActivity: true,
          // 카카오톡 공유 메시지의 버튼으로 앱을 열 수 있게 합니다.
          forwardKakaoLinkIntentFilterToMainActivity: true,
        },
        ios: { handleKakaoOpenUrl: true },
      },
    ]);
  }

  return {
    ...config,
    name: config.name ?? 'Travel Together',
    slug: config.slug ?? 'travel-together',
    plugins,
  };
}
