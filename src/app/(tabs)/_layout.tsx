import { NativeTabs } from 'expo-router/native-tabs';

import { Colors, FontFamily } from '@/constants/theme';
import { useRequireLogin } from '@/hooks/use-login-guard';
import { useAuthStore } from '@/stores/auth-store';

/** 아이폰이 탭을 옮길 때 넣는 겹침 효과를 끕니다. 켜 두면 내용이 서서히 나타나는 효과(BottomTabFadeView)와 겹칩니다. */
const TAB_NATIVE_PROPS = { animation: 'none' } as const;

export default function TabsLayout() {
  const isLoggedIn = useAuthStore(state => state.accessToken !== null);
  const requireLogin = useRequireLogin();

  return (
    <NativeTabs
      backgroundColor={Colors.surface}
      tintColor={Colors.main}
      indicatorColor={Colors.background}
      labelStyle={{ fontFamily: FontFamily.base }}
    >
      <NativeTabs.Trigger name="index" unstable_nativeProps={TAB_NATIVE_PROPS}>
        <NativeTabs.Trigger.Label>홈</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'house', selected: 'house.fill' }}
          md="home"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="trips" unstable_nativeProps={TAB_NATIVE_PROPS}>
        <NativeTabs.Trigger.Label>여행</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf="point.topleft.down.to.point.bottomright.curvepath"
          md="route"
        />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="map" unstable_nativeProps={TAB_NATIVE_PROPS}>
        <NativeTabs.Trigger.Label>지도</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'map', selected: 'map.fill' }}
          md="map"
        />
      </NativeTabs.Trigger>
      {/* 로그인하지 않았으면 탭을 옮기지 않고 그 자리에서 로그인 안내를 띄웁니다. */}
      <NativeTabs.Trigger
        name="my"
        unstable_nativeProps={TAB_NATIVE_PROPS}
        disabled={!isLoggedIn}
        listeners={{ tabPress: () => requireLogin(() => {}) }}
      >
        <NativeTabs.Trigger.Label>마이페이지</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon
          sf={{ default: 'person', selected: 'person.fill' }}
          md="person"
        />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
