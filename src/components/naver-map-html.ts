import { Colors, FontSize } from '@/constants/theme';

/** 번호 마커 동그라미의 지름(px). 테두리 2px 포함 */
const MARKER_SIZE = 28;

/**
 * WebView 안에서 열리는 네이버 지도 페이지(HTML 문자열)를 만듭니다.
 * 이 문자열 안의 코드는 RN이 아니라 WebView(작은 브라우저)에서 도는 일반 웹 JS입니다.
 *
 * - RN → 지도: injectJavaScript 로 `window.drawPlaces(places, options)` 를 호출합니다.
 *   options.showRoute 가 false 면 번호와 경로 선 없이 마커만 그립니다.
 *   options.padding 은 장소를 모두 보이게 맞출 때 가장자리에서 띄우는 거리입니다.
 * - RN → 지도: `window.selectPlaces(placeId 배열)` 로 고른 마커들만 노란색으로 바꿉니다.
 *   다시 그리지 않으므로 지도 위치는 그대로입니다. 고른 값은 기억해 두고 다시 그릴 때도 씁니다.
 * - 지도 → RN: `window.ReactNativeWebView.postMessage(JSON 문자열)` 로 알립니다.
 *   { type: 'READY' } | { type: 'MARKER_PRESS', placeId } | { type: 'ERROR', message }
 */
export function createNaverMapHtml(clientId: string): string {
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport"
  content="width=device-width, initial-scale=1, maximum-scale=1" />
<style>
  html, body, #map { margin: 0; width: 100%; height: 100%; }
  .marker {
    box-sizing: border-box;
    width: ${MARKER_SIZE}px;
    height: ${MARKER_SIZE}px;
    border-radius: ${MARKER_SIZE / 2}px;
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
  .marker.muted { background: ${Colors.border}; }
  /* 흰 글자는 노랑 위에서 잘 안 보여서 짙은 글자를 씁니다. 흐린 마커여도 고르면 노랑입니다. */
  .marker.selected { background: ${Colors.mapSelected}; color: ${Colors.navy}; }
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
  // Client ID 가 틀렸거나 콘솔의 Web 서비스 URL 이 맞지 않으면 네이버가 호출합니다.
  window.navermap_authFailure = function () {
    send({
      type: 'ERROR',
      message: '네이버 지도 인증 실패 (Client ID · Web 서비스 URL 확인)',
    });
  };

  var map = null;
  // { marker, place } 목록. 고른 마커를 바꿀 때 장소 값이 필요해 함께 둡니다.
  var markers = [];
  var line = null;
  var showRoute = true;
  var selectedIds = [];

  // 마커 모양(HTML). 고른 장소는 selected, 흐린 장소는 muted 를 붙입니다.
  function markerIcon(place) {
    var className = 'marker';
    if (isSelected(place)) {
      className += ' selected';
    } else if (place.isMuted) {
      className += ' muted';
    }
    return {
      content:
        '<div class="' + className + '">' +
        (showRoute ? place.order : '') +
        '</div>',
      size: new naver.maps.Size(${MARKER_SIZE}, ${MARKER_SIZE}),
      anchor: new naver.maps.Point(${MARKER_SIZE / 2}, ${MARKER_SIZE / 2}),
    };
  }

  // 고른 마커가 다른 마커에 가리지 않게 맨 위로 올립니다.
  function markerZIndex(place) {
    return isSelected(place) ? 100 : 0;
  }

  function isSelected(place) {
    return selectedIds.indexOf(place.id) !== -1;
  }

  // 네이버 지도 스크립트 바로 다음 <script> 에서 부릅니다.
  // (주소에 callback= 을 붙이면 naver.maps 가 만들어지기 전에 불려서 쓰지 않습니다)
  function initMap() {
    map = new naver.maps.Map('map', {
      center: new naver.maps.LatLng(37.5665, 126.978),
      zoom: 13,
    });
    send({ type: 'READY' });
  }

  // RN 이 injectJavaScript 로 호출합니다. 이전 마커와 선을 지우고 다시 그립니다.
  window.drawPlaces = function (places, options) {
    showRoute = options.showRoute;
    if (!map) return;
    markers.forEach(function (item) { item.marker.setMap(null); });
    markers = [];
    if (line) {
      line.setMap(null);
      line = null;
    }
    if (places.length === 0) return;

    var path = places.map(function (place) {
      var position = new naver.maps.LatLng(place.latitude, place.longitude);

      // 번호가 적힌 동그라미 마커(경로가 없으면 빈 동그라미). anchor 를 가운데로 맞춰 좌표 위에 놓습니다.
      var marker = new naver.maps.Marker({
        position: position,
        map: map,
        icon: markerIcon(place),
        zIndex: markerZIndex(place),
      });
      naver.maps.Event.addListener(marker, 'click', function () {
        send({ type: 'MARKER_PRESS', placeId: place.id });
      });
      markers.push({ marker: marker, place: place });
      return position;
    });

    // 순서대로 잇는 경로 선 (직선)
    if (showRoute) {
      line = new naver.maps.Polyline({
        map: map,
        path: path,
        strokeWeight: 3,
        strokeColor: '${Colors.main}',
        strokeOpacity: 0.9,
      });
    }

    // 모든 장소가 보이게 맞춥니다. 장소가 하나일 때 너무 확대되지 않게 maxZoom 을 둡니다.
    map.fitBounds(path, {
      top: options.padding.top,
      right: options.padding.right,
      bottom: options.padding.bottom,
      left: options.padding.left,
      maxZoom: 16,
    });
  };

  // RN 이 injectJavaScript 로 호출합니다. 마커 모양만 바꾸고 지도 위치는 건드리지 않습니다.
  window.selectPlaces = function (placeIds) {
    selectedIds = placeIds;
    markers.forEach(function (item) {
      item.marker.setIcon(markerIcon(item.place));
      item.marker.setZIndex(markerZIndex(item.place));
    });
  };
</script>
<script
  src="https://oapi.map.naver.com/openapi/v3/maps.js?ncpKeyId=${clientId}"
  onerror="send({ type: 'ERROR', message: '네이버 지도 스크립트를 불러오지 못했습니다' })"
></script>
<script>
  // 위 스크립트가 끝까지 실행된 뒤에 이 줄이 실행되므로 naver.maps 가 있습니다.
  // 스크립트를 못 불러왔으면 위 onerror 가 이미 ERROR 를 보냈으므로 건너뜁니다.
  if (window.naver && window.naver.maps) {
    initMap();
  }
</script>
</body>
</html>`;
}
