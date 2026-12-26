import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { AppText } from '@/components/app-text';
import { createNaverMapHtml } from '@/components/naver-map-html';
import { Colors, FontSize, Spacing } from '@/constants/theme';

const NAVER_MAP_CLIENT_ID = process.env.EXPO_PUBLIC_NAVER_MAP_CLIENT_ID ?? '';
const MAP_HTML = createNaverMapHtml(NAVER_MAP_CLIENT_ID);
/** 네이버 클라우드 콘솔 Maps Application 의 [Web 서비스 URL]과 같아야 지도가 뜹니다. */
const MAP_BASE_URL = 'https://localhost';

/**
 * react-native-webview 14 의 타입은 props 를 `WebViewProps & undefined` 로 선언해서
 * TypeScript 6 에서는 props 가 never 가 됩니다. 제네릭을 object 로 고정해 씁니다.
 */
const MapWebView = WebView<object>;

/** 장소가 모두 보이게 맞출 때 지도 가장자리에서 띄우는 거리(px) */
const MAP_EDGE_PADDING = 40;
/** 고른 장소가 없을 때의 기본값 */
const NO_SELECTED_IDS: string[] = [];
/** 마커가 없을 때의 기본값 */
const NO_PLACES: MapPlace[] = [];
const NO_ROUTE_PLACES: RoutePlace[] = [];

/** 지도 위의 한 위치(위도·경도) */
export type MapLocation = {
  latitude: number;
  longitude: number;
};

/** 지도를 특정 마커로 옮기는 요청 */
export type MapFocus = {
  id: string;
  /** 마커가 지도 가운데보다 위에 오게 할 거리(px). 아래를 덮는 요소가 있을 때 씁니다. */
  offsetY: number;
  /** true 면 지금 확대 단계를 그대로 두고 옮기기만 합니다. 기본은 멀리서 보고 있으면 확대합니다. */
  isZoomKept?: boolean;
  /** true 면 focus 를 null 로 바꿀 때 옮기기 전의 위치와 확대로 돌아갑니다. */
  isTemporary?: boolean;
};

/** 지도에 그릴 장소 하나(일반 마커) */
export type MapPlace = {
  /** 마커를 눌렀을 때 돌려받는 값. 새로 추가한 장소도 겹치지 않게 문자열입니다. (두 층을 통틀어 겹치면 안 됩니다) */
  id: string;
  latitude: number;
  longitude: number;
  /** 있으면 마커 아래에 적습니다. */
  name?: string;
  /** true면 회색 마커로 흐리게 그립니다. (예: 북마크를 푼 장소) */
  isMuted?: boolean;
};

/** 경로로 이을 장소 하나. 방문 순서(order)가 마커 번호와 선의 순서입니다. */
export type RoutePlace = MapPlace & {
  /** 마커에 적을 방문 순서 번호 */
  order: number;
};

/** 지도(WebView) → RN 으로 오는 메시지 */
type MapMessage =
  | { type: 'READY' }
  | { type: 'MARKER_PRESS'; placeId: string }
  | { type: 'ERROR'; message: string };

type PlaceMapProps = {
  /** 일반 마커. 서로 잇지 않고 번호도 없이 점만 찍습니다. (검색 결과, 북마크 등) */
  places?: MapPlace[];
  /** 번호 마커와 순서대로 잇는 경로 선. (일차별 코스) places 와 함께 쓸 수 있습니다. */
  routePlaces?: RoutePlace[];
  /**
   * 지도 위쪽을 다른 화면 요소(칩 줄, 검색창 등)가 덮을 때, 그 높이만큼 위에서 띄워
   * 마커가 그 밑에 깔리지 않게 합니다. 기본은 다른 가장자리와 같은 거리입니다.
   */
  topInset?: number;
  /** false 면 장소가 바뀌어도 지도 위치와 확대를 그대로 둡니다. 기본은 모두 보이게 맞춥니다. */
  fitToPlaces?: boolean;
  /**
   * 주면 그린 마커 대신 이 위치들이 모두 보이게 맞춥니다. (예: 검색 결과를 그리되 담긴 장소에 맞추기)
   * 빈 배열이면 지도를 그대로 두고, 위치가 생겼을 때 맞춥니다.
   */
  fitPlaces?: MapLocation[];
  /**
   * 주면 이 값이 바뀐 뒤 처음 마커를 그릴 때만 지도를 맞춥니다.
   * 같은 값인 동안 장소가 더해지면(다음 쪽) 지도를 그대로 둡니다.
   */
  fitKey?: string;
  /**
   * 지도 아래쪽을 바텀시트 같은 요소가 덮을 때, 그 높이만큼 띄웁니다.
   * topInset·bottomInset 은 장소에 맞추는 순간에만 쓰고, 값만 바뀌면(시트를 접고 펼 때) 다시 맞추지 않습니다.
   */
  bottomInset?: number;
  /**
   * 지도 아래쪽을 덮는 요소의 높이.
   * 값이 바뀌면(시트를 접고 펼 때) 보이는 지도의 한가운데에 있던 곳을 새로 보이는 지도의 한가운데로 옮깁니다.
   */
  coveredBottom?: number;
  /**
   * 오른쪽 위의 네이버 로고(높이 10)를 위에서 띄우는 거리. 기본은 지도 맨 위입니다.
   * 헤더가 없어 지도가 상태 표시줄 뒤까지 올라가는 화면만 그 높이를 넘깁니다.
   * 로고는 가리면 안 되므로, 지도 위에 띄우는 검색창·칩은 로고 아래에서 시작하게 둡니다.
   */
  logoTop?: number;
  /** true 면 덮는 높이가 바뀌어도 지도를 옮기지 않습니다. */
  isCenterFixed?: boolean;
  /** true 면 가까운 일반 마커를 묶음 마커로 보여 줍니다. */
  isClustered?: boolean;
  /** 있으면 내 위치를 파란 점으로 그립니다. 마커가 없으면 처음 한 번 그 위치로 엽니다. */
  myLocation?: MapLocation | null;
  /** 값이 바뀔 때마다 지도를 내 위치로 옮깁니다. (내 위치 버튼) */
  recenterKey?: number;
  /** 새 객체를 넘길 때마다 그 장소의 마커로 지도를 옮깁니다. */
  focus?: MapFocus | null;
  /** 고른 장소들의 id. 그 마커만 노란색으로 그립니다. 바뀌어도 지도 위치는 그대로입니다. */
  selectedIds?: string[];
  onMarkerPress?: (placeId: string) => void;
};

/**
 * 지도(지금은 네이버 지도 JS API)를 WebView에 띄우고, 마커를 두 층으로 그립니다.
 * routePlaces 는 번호 마커와 경로 선으로, places 는 서로 잇지 않는 일반 마커로 그립니다.
 * 지도 회사가 바뀌면 HTML 파일만 바꾸고 이 컴포넌트를 쓰는 곳은 그대로 둡니다.
 */
export function PlaceMap({
  places = NO_PLACES,
  routePlaces = NO_ROUTE_PLACES,
  topInset = MAP_EDGE_PADDING,
  fitToPlaces = true,
  fitPlaces,
  fitKey,
  bottomInset = MAP_EDGE_PADDING,
  coveredBottom = 0,
  logoTop = 0,
  isCenterFixed = false,
  isClustered = false,
  myLocation = null,
  recenterKey = 0,
  focus = null,
  selectedIds = NO_SELECTED_IDS,
  onMarkerPress,
}: PlaceMapProps) {
  // 배열은 그릴 때마다 새로 만들어지므로, 내용이 바뀔 때만 지도에 알리도록 글자로 비교합니다.
  // (배열 그대로 비교하면 시트를 접거나 카드를 누르기만 해도 지도를 다시 맞춰, 옮겨 둔 위치를 잃습니다)
  const selectedIdsJson = JSON.stringify(selectedIds);
  const placesJson = JSON.stringify(places.map(pickMarkerFields));
  const routePlacesJson = JSON.stringify(routePlaces.map(pickMarkerFields));
  const fitPointsJson = JSON.stringify(
    fitPlaces?.map(({ latitude, longitude }) => ({ latitude, longitude })),
  );
  const webViewRef = useRef<WebView<object>>(null);
  // 마지막으로 본 fitKey 와, 그 값으로 지도를 맞췄는지
  const fitStateRef = useRef<{ key: string | undefined; isFitted: boolean }>({
    key: undefined,
    isFitted: false,
  });
  const [isReady, setIsReady] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 덮인 높이(topInset·bottomInset)는 그리는 순간의 값을 읽기만 합니다. 시트를 접고 펼 때 다시 그리지 않습니다.
  const drawPlaces = useEffectEvent(() => {
    // 맞출 곳이 없는 값(결과 없는 검색)으로 바뀌어도 기록해, 전의 값으로 돌아오면 다시 맞춥니다.
    if (fitStateRef.current.key !== fitKey) {
      fitStateRef.current = { key: fitKey, isFitted: false };
    }
    const shouldFit =
      fitToPlaces && (fitKey === undefined || !fitStateRef.current.isFitted);
    // 맞출 곳이 없을 때는 맞춘 것으로 치지 않아, 장소를 받은 뒤에 맞춥니다.
    const fitCount = fitPlaces?.length ?? places.length + routePlaces.length;
    if (shouldFit && fitCount > 0) fitStateRef.current.isFitted = true;
    const padding = {
      top: topInset,
      right: MAP_EDGE_PADDING,
      bottom: bottomInset,
      left: MAP_EDGE_PADDING,
    };
    webViewRef.current?.injectJavaScript(
      `window.drawPlaces(${placesJson}, ${routePlacesJson}, { fit: ${shouldFit}, fitPoints: ${fitPointsJson}, padding: ${JSON.stringify(padding)}, cluster: ${isClustered} }); true;`,
    );
  });

  // 아래쪽을 덮는 높이가 바뀌면(시트를 접고 펼 때) 보던 곳을 가운데에 둡니다.
  // 장소도 함께 바뀌면 장소에 맞추는 것이 마지막이 되도록, 아래의 다시 그리기보다 먼저 둡니다.
  useEffect(() => {
    if (!isReady) return;
    webViewRef.current?.injectJavaScript(
      `window.setCoveredBottom(${coveredBottom}, ${isCenterFixed}); true;`,
    );
  }, [isReady, coveredBottom, isCenterFixed]);

  // 네이버 로고를 상태 표시줄에 가리지 않는 맨 위에 둡니다.
  useEffect(() => {
    if (!isReady) return;
    webViewRef.current?.injectJavaScript(
      `window.setLogoTop(${logoTop}); true;`,
    );
  }, [isReady, logoTop]);

  // 지도가 준비됐거나 장소의 내용이 바뀌면 지도에 다시 그리라고 명령합니다. (RN → 지도)
  useEffect(() => {
    if (isReady) drawPlaces();
  }, [
    isReady,
    placesJson,
    routePlacesJson,
    fitToPlaces,
    fitPointsJson,
    fitKey,
  ]);

  // 내 위치가 바뀌면 점만 옮깁니다.
  const myLatitude = myLocation?.latitude;
  const myLongitude = myLocation?.longitude;
  useEffect(() => {
    if (!isReady || myLatitude === undefined || myLongitude === undefined) {
      return;
    }
    webViewRef.current?.injectJavaScript(
      `window.setMyLocation(${myLatitude}, ${myLongitude}); true;`,
    );
  }, [isReady, myLatitude, myLongitude]);

  // 내 위치 버튼을 누르면(recenterKey 가 바뀌면) 내 위치로 옮깁니다.
  useEffect(() => {
    if (!isReady || recenterKey === 0) return;
    webViewRef.current?.injectJavaScript('window.recenter(); true;');
  }, [isReady, recenterKey]);

  // 목록에서 장소를 고르면 그 마커로 옮깁니다.
  useEffect(() => {
    if (!isReady) return;
    webViewRef.current?.injectJavaScript(
      focus === null
        ? 'window.restoreView(); true;'
        : `window.focusPlace(${JSON.stringify(focus.id)}, ${focus.offsetY}, ${focus.isZoomKept === true}, ${focus.isTemporary === true}); true;`,
    );
  }, [isReady, focus]);

  // 고른 마커가 바뀌면 색만 바꾸라고 명령합니다. 다시 그리지 않아 지도가 움직이지 않습니다.
  // (지도 쪽이 고른 값을 기억하므로 places 가 바뀌어 다시 그려도 유지됩니다)
  useEffect(() => {
    if (!isReady) return;
    webViewRef.current?.injectJavaScript(
      `window.selectPlaces(${selectedIdsJson}); true;`,
    );
  }, [isReady, selectedIdsJson]);

  // 지도에서 온 메시지를 받습니다. (지도 → RN)
  function handleMessage(event: WebViewMessageEvent) {
    const message = parseMapMessage(event.nativeEvent.data);
    if (message === null) return;

    if (message.type === 'READY') {
      setIsReady(true);
    } else if (message.type === 'MARKER_PRESS') {
      onMarkerPress?.(message.placeId);
    } else {
      setErrorMessage(message.message);
    }
  }

  if (NAVER_MAP_CLIENT_ID === '' || errorMessage !== null) {
    return (
      <View style={styles.notice}>
        <AppText style={styles.noticeText}>
          {NAVER_MAP_CLIENT_ID === ''
            ? '.env.local 에 EXPO_PUBLIC_NAVER_MAP_CLIENT_ID 가 없습니다.'
            : `지도를 불러오지 못했어요. (${errorMessage})`}
        </AppText>
      </View>
    );
  }

  return (
    <MapWebView
      ref={webViewRef}
      style={styles.map}
      source={{ html: MAP_HTML, baseUrl: MAP_BASE_URL }}
      originWhitelist={['*']}
      onMessage={handleMessage}
    />
  );
}

/**
 * 지도(WebView)로 넘길 값을 마커를 그리는 데 필요한 것만 남깁니다.
 * WebView 는 외부 지도 스크립트를 불러오는 환경이라, 마커 아래에 적을 장소 이름 말고 나머지 값은 넘기지 않습니다.
 */
function pickMarkerFields(place: MapPlace | RoutePlace) {
  return {
    id: place.id,
    latitude: place.latitude,
    longitude: place.longitude,
    name: place.name,
    isMuted: place.isMuted,
    order: 'order' in place ? place.order : undefined,
  };
}

/** 문자열 메시지를 MapMessage로 바꿉니다. 모양이 다르면 null을 돌려줍니다. */
function parseMapMessage(data: string): MapMessage | null {
  let value: unknown;
  try {
    value = JSON.parse(data);
  } catch {
    return null;
  }

  if (typeof value !== 'object' || value === null || !('type' in value)) {
    return null;
  }
  if (value.type === 'READY') {
    return { type: 'READY' };
  }
  if (
    value.type === 'MARKER_PRESS' &&
    'placeId' in value &&
    typeof value.placeId === 'string'
  ) {
    return { type: 'MARKER_PRESS', placeId: value.placeId };
  }
  if (
    value.type === 'ERROR' &&
    'message' in value &&
    typeof value.message === 'string'
  ) {
    return { type: 'ERROR', message: value.message };
  }
  return null;
}

const styles = StyleSheet.create({
  map: { flex: 1 },
  notice: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.md,
    backgroundColor: Colors.background,
  },
  noticeText: {
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
