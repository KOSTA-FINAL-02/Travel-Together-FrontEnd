import { Colors, FontSize } from '@/constants/theme';

/**
 * WebView 안에서 열리는 카카오맵 페이지(HTML 문자열)를 만듭니다.
 * 이 문자열 안의 코드는 RN이 아니라 WebView(작은 브라우저)에서 도는 일반 웹 JS입니다.
 *
 * - RN → 지도: injectJavaScript 로 `window.drawPlaces(places)` 를 호출합니다.
 * - 지도 → RN: `window.ReactNativeWebView.postMessage(JSON 문자열)` 로 알립니다.
 *   { type: 'READY' } | { type: 'MARKER_PRESS', placeId } | { type: 'ERROR', message }
 */
export function createKakaoMapHtml(appKey: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport"
  content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  html, body, #map { margin: 0; width: 100%; height: 100%; }
  .marker {
    width: 24px;
    height: 24px;
    border-radius: 12px;
    border: 2px solid ${Colors.surface};
    background: ${Colors.main};
    color: ${Colors.surface};
    font-family: sans-serif;
    font-size: ${FontSize.sm}px;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
  }
</style>
</head>
<body>
<div id="map"></div>
<script>
  // 지도 → RN 으로 메시지를 보냅니다. 메시지는 문자열만 오갈 수 있습니다.
  function send(message) {
    window.ReactNativeWebView.postMessage(JSON.stringify(message));
  }
  window.onerror = function (message) {
    send({ type: 'ERROR', message: String(message) });
  };
</script>
<script
  src="https://dapi.kakao.com/v2/maps/sdk.js?appkey=${appKey}&autoload=false"
  onerror="send({ type: 'ERROR', message: '카카오맵 스크립트를 불러오지 못했습니다' })"
></script>
<script>
  var map = null;
  var overlays = [];
  var line = null;

  // RN 이 injectJavaScript 로 호출합니다. 이전 마커와 선을 지우고 다시 그립니다.
  window.drawPlaces = function (places) {
    if (!map) return;
    overlays.forEach(function (overlay) { overlay.setMap(null); });
    overlays = [];
    if (line) {
      line.setMap(null);
      line = null;
    }
    if (places.length === 0) return;

    var bounds = new kakao.maps.LatLngBounds();
    var path = places.map(function (place) {
      var position = new kakao.maps.LatLng(place.latitude, place.longitude);
      bounds.extend(position);

      // 번호가 적힌 동그라미 마커
      var element = document.createElement('div');
      element.className = 'marker';
      element.textContent = String(place.order);
      element.addEventListener('click', function () {
        send({ type: 'MARKER_PRESS', placeId: place.id });
      });

      var overlay = new kakao.maps.CustomOverlay({
        position: position,
        content: element,
        clickable: true,
      });
      overlay.setMap(map);
      overlays.push(overlay);
      return position;
    });

    // 순서대로 잇는 경로 선
    line = new kakao.maps.Polyline({
      path: path,
      strokeWeight: 3,
      strokeColor: '${Colors.main}',
      strokeOpacity: 0.9,
    });
    line.setMap(map);
    map.setBounds(bounds);
  };

  // autoload=false 이므로 직접 load 를 불러야 지도가 준비됩니다.
  if (window.kakao) {
    kakao.maps.load(function () {
      map = new kakao.maps.Map(document.getElementById('map'), {
        center: new kakao.maps.LatLng(37.5665, 126.978),
        level: 5,
      });
      send({ type: 'READY' });
    });
  }
</script>
</body>
</html>`;
}
