import { Colors, FontSize } from '@/constants/theme';

/** 번호 마커 동그라미의 지름(px). 테두리 2px 포함 */
const MARKER_SIZE = 28;
/** 번호 없는 일반 마커의 지름(px). 테두리 2px 포함 */
const PIN_SIZE = 18;
/** 장소가 하나일 때 지도를 여는 확대 정도 (fitBounds 의 maxZoom 과 같습니다) */
const SINGLE_PLACE_ZOOM = 16;
/** 내 위치 점의 지름(px). 테두리 3px 포함 */
const MY_LOCATION_SIZE = 18;
/** 내 위치로 옮길 때의 지도 확대 단계 */
const MY_LOCATION_ZOOM = 15;
/** 장소를 골라 옮길 때 이 단계보다 멀면 확대합니다. */
const FOCUS_MIN_ZOOM = 16;

/**
 * WebView 안에서 열리는 네이버 지도 페이지(HTML 문자열)를 만듭니다.
 * 이 문자열 안의 코드는 RN이 아니라 WebView(작은 브라우저)에서 도는 일반 웹 JS입니다.
 *
 * - RN → 지도: injectJavaScript 로 `window.drawPlaces(places, routePlaces, options)` 를 호출합니다.
 *   routePlaces 는 번호 마커와 순서대로 잇는 경로 선으로, places 는 잇지 않는 일반 마커로 그립니다.
 *   options.fit 이 false 면 장소를 모두 보이게 맞추지 않고 지도 위치·확대를 그대로 둡니다.
 *   options.padding 은 장소를 모두 보이게 맞출 때 가장자리에서 띄우는 거리입니다.
 * - RN → 지도: `window.selectPlaces(placeId 배열)` 로 고른 마커들만 노란색으로 바꿉니다.
 *   다시 그리지 않으므로 지도 위치는 그대로입니다. 고른 값은 기억해 두고 다시 그릴 때도 씁니다.
 * - RN → 지도: `window.setMyLocation(위도, 경도)` 로 내 위치 점을 그립니다. 마커가 없을 때 처음 한 번은 그 위치로 옮깁니다.
 *   `window.recenter()` 는 내 위치로, `window.focusPlace(placeId, offsetY)` 는 그 장소 마커로 지도를 옮깁니다.
 *   마커는 화면 가운데보다 offsetY(px)만큼 위에 옵니다. (아래를 시트가 덮을 때)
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
  .marker.pin {
    width: ${PIN_SIZE}px;
    height: ${PIN_SIZE}px;
    border-radius: ${PIN_SIZE / 2}px;
  }
  /* 내 위치: 파란 점과 연한 파란 테두리 */
  .me {
    box-sizing: border-box;
    width: ${MY_LOCATION_SIZE}px;
    height: ${MY_LOCATION_SIZE}px;
    border-radius: ${MY_LOCATION_SIZE / 2}px;
    border: 3px solid ${Colors.surface};
    background: ${Colors.blue};
    box-shadow: 0 0 0 4px ${Colors.blue}33;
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
  var selectedIds = [];

  // 마커 모양(HTML). 고른 장소는 selected, 흐린 장소는 muted 를 붙입니다.
  // 경로 마커(isRoute)만 번호를 적습니다.
  function markerIcon(place, isRoute) {
    var className = isRoute ? 'marker' : 'marker pin';
    var diameter = isRoute ? ${MARKER_SIZE} : ${PIN_SIZE};
    if (isSelected(place)) {
      className += ' selected';
    } else if (place.isMuted) {
      className += ' muted';
    }
    return {
      content:
        '<div class="' + className + '">' +
        (isRoute ? place.order : '') +
        '</div>',
      size: new naver.maps.Size(diameter, diameter),
      anchor: new naver.maps.Point(diameter / 2, diameter / 2),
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
  window.drawPlaces = function (places, routePlaces, options) {
    if (!map) return;
    markers.forEach(function (item) { item.marker.setMap(null); });
    markers = [];
    if (line) {
      line.setMap(null);
      line = null;
    }

    // 번호가 적힌 동그라미 마커(경로 층) 또는 빈 동그라미(일반 층).
    // anchor 를 가운데로 맞춰 좌표 위에 놓습니다.
    function addMarker(place, isRoute) {
      var position = new naver.maps.LatLng(place.latitude, place.longitude);
      var marker = new naver.maps.Marker({
        position: position,
        map: map,
        icon: markerIcon(place, isRoute),
        zIndex: markerZIndex(place),
      });
      naver.maps.Event.addListener(marker, 'click', function () {
        send({ type: 'MARKER_PRESS', placeId: place.id });
      });
      markers.push({ marker: marker, place: place, isRoute: isRoute });
      return position;
    }

    var routePath = routePlaces.map(function (place) {
      return addMarker(place, true);
    });
    var pinPath = places.map(function (place) {
      return addMarker(place, false);
    });
    var path = routePath.concat(pinPath);
    if (path.length === 0) return;

    // 경로 층만 순서대로 잇는 선(직선). 일반 마커는 잇지 않습니다.
    if (routePath.length > 1) {
      line = new naver.maps.Polyline({
        map: map,
        path: routePath,
        strokeWeight: 3,
        strokeColor: '${Colors.main}',
        strokeOpacity: 0.9,
      });
    }

    // 지도 위치를 그대로 두라고 했으면 맞추지 않습니다.
    if (!options.fit) return;

    // 장소가 하나면 영역이 점이라 fitBounds 가 지도를 옮기지 못합니다. 그 위치를 가운데로 엽니다.
    if (path.length === 1) {
      map.setCenter(path[0]);
      map.setZoom(${SINGLE_PLACE_ZOOM});
      // 위·아래를 다른 요소가 덮고 있으면 남은 영역의 가운데로 옮깁니다.
      map.panBy(
        new naver.maps.Point(
          (options.padding.right - options.padding.left) / 2,
          (options.padding.bottom - options.padding.top) / 2
        )
      );
      return;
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

  var myMarker = null;
  var myPosition = null;
  var hasCenteredOnMe = false;

  // RN 이 injectJavaScript 로 호출합니다. 내 위치 점을 그리거나 옮깁니다.
  window.setMyLocation = function (latitude, longitude) {
    myPosition = new naver.maps.LatLng(latitude, longitude);
    if (!map) return;
    if (myMarker) {
      myMarker.setPosition(myPosition);
    } else {
      myMarker = new naver.maps.Marker({
        position: myPosition,
        map: map,
        zIndex: 200,
        icon: {
          content: '<div class="me"></div>',
          size: new naver.maps.Size(${MY_LOCATION_SIZE}, ${MY_LOCATION_SIZE}),
          anchor: new naver.maps.Point(${MY_LOCATION_SIZE / 2}, ${MY_LOCATION_SIZE / 2}),
        },
      });
    }
    // 처음 위치를 받았을 때, 보여줄 장소가 없으면 내 위치 중심으로 엽니다.
    if (!hasCenteredOnMe && markers.length === 0) {
      hasCenteredOnMe = true;
      map.setCenter(myPosition);
      map.setZoom(${MY_LOCATION_ZOOM});
    }
  };

  window.recenter = function () {
    if (!map || !myPosition) return;
    map.setCenter(myPosition);
    map.setZoom(${MY_LOCATION_ZOOM});
  };

  window.focusPlace = function (placeId, offsetY) {
    if (!map) return;
    var item = markers.find(function (entry) {
      return entry.place.id === placeId;
    });
    if (!item) return;
    var position = item.marker.getPosition();
    if (map.getZoom() >= ${FOCUS_MIN_ZOOM}) {
      // 이미 가까우면 확대 없이 옮기기만 합니다. 같은 마커를 또 눌러도 움직이지 않습니다.
      var projection = map.getProjection();
      var point = projection.fromCoordToOffset(position);
      point.y += offsetY;
      map.panTo(projection.fromOffsetToCoord(point));
    } else {
      // 멀면 애니메이션 없이 한 번에 옮깁니다. (확대·축소를 오가는 효과가 어지러워서)
      map.setCenter(position);
      map.setZoom(${FOCUS_MIN_ZOOM});
      map.panBy(new naver.maps.Point(0, offsetY));
    }
  };

  // RN 이 injectJavaScript 로 호출합니다. 마커 모양만 바꾸고 지도 위치는 건드리지 않습니다.
  window.selectPlaces = function (placeIds) {
    selectedIds = placeIds;
    markers.forEach(function (item) {
      item.marker.setIcon(markerIcon(item.place, item.isRoute));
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
