import { Colors, FontSize } from '@/constants/theme';

/** 번호 마커 동그라미의 지름(px). 테두리 2px 포함 */
const MARKER_SIZE = 28;
/** 번호 없는 일반 마커의 지름(px). 테두리 2px 포함 */
const PIN_SIZE = 18;
/** 장소에 맞출 때 가장 가깝게 확대하는 단계. 장소가 하나이거나 서로 가까우면 이 단계로 엽니다. */
const MAX_FIT_ZOOM = 16;
/** 내 위치 점의 지름(px). 테두리 3px 포함 */
const MY_LOCATION_SIZE = 18;
/** 내 위치로 옮길 때의 지도 확대 단계 */
const MY_LOCATION_ZOOM = 15;
/** 장소를 골라 옮길 때 이 단계보다 멀면 확대합니다. */
const FOCUS_MIN_ZOOM = 16;
/** 화면에서 이 거리(px)보다 가까운 일반 마커는 하나로 묶습니다. */
const CLUSTER_RADIUS = 44;
/** 장소로 미끄러져 가는 시간(ms) */
const MOVE_DURATION = 400;
/** 묶음 마커의 지름(px). 테두리 2px 포함 */
const CLUSTER_SIZE = 34;

/**
 * WebView 안에서 열리는 네이버 지도 페이지(HTML 문자열)를 만듭니다.
 * 이 문자열 안의 코드는 RN이 아니라 WebView(작은 브라우저)에서 도는 일반 웹 JS입니다.
 *
 * - RN → 지도: injectJavaScript 로 `window.drawPlaces(places, routePlaces, options)` 를 호출합니다.
 *   routePlaces 는 번호 마커와 순서대로 잇는 경로 선으로, places 는 잇지 않는 일반 마커로 그립니다.
 *   options.fit 이 false 면 장소를 모두 보이게 맞추지 않고 지도 위치·확대를 그대로 둡니다.
 *   options.fitPoints 가 있으면 그린 마커 대신 그 위치들에 맞춥니다. (빈 배열이면 그대로 둡니다)
 *   options.padding 은 장소를 모두 보이게 맞출 때 가장자리에서 띄우는 거리입니다.
 *   options.cluster 가 true 면 화면에서 가까운 일반 마커를 개수를 적은 묶음 마커 하나로 보입니다.
 *   (경로 마커와 고른 마커는 묶지 않습니다. 묶음을 누르면 그 장소들이 보이게 확대합니다)
 * - RN → 지도: `window.selectPlaces(placeId 배열)` 로 고른 마커들만 노란색으로 바꿉니다.
 *   다시 그리지 않으므로 지도 위치는 그대로입니다. 고른 값은 기억해 두고 다시 그릴 때도 씁니다.
 * - RN → 지도: `window.setMyLocation(위도, 경도)` 로 내 위치 점을 그립니다. 마커가 없을 때 처음 한 번은 그 위치로 옮깁니다.
 *   isTemporary 로 옮긴 것은 `window.restoreView()` 로 옮기기 전 위치와 확대에 돌려놓습니다.
 *   `window.recenter()` 는 내 위치로, `window.focusPlace(placeId, offsetY)` 는 그 장소 마커로 지도를 옮깁니다.
 *   마커는 화면 가운데보다 offsetY(px)만큼 위에 옵니다. (아래를 시트가 덮을 때)
 * - RN → 지도: `window.setCoveredBottom(px)` 로 지도 아래쪽이 시트에 덮인 높이를 알립니다.
 *   높이가 바뀌면 보이는 지도의 한가운데에 있던 곳이 새로 보이는 지도의 한가운데로 오게 옮깁니다. (확대는 그대로)
 * - RN → 지도: `window.setLogoTop(px)` 로 오른쪽 위의 네이버 로고를 위에서 그만큼 띄웁니다. (상태 표시줄이 덮을 때)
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
  .marker-label {
    position: absolute;
    top: 100%;
    left: 50%;
    transform: translateX(-50%);
    max-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: ${Colors.text};
    font-size: ${FontSize.xs}px;
    font-weight: 700;
    line-height: 1.4;
    text-shadow: 0 0 2px ${Colors.surface}, 0 0 2px ${Colors.surface},
      0 0 2px ${Colors.surface};
  }
  .marker {
    position: relative;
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
  .cluster {
    width: ${CLUSTER_SIZE}px;
    height: ${CLUSTER_SIZE}px;
    border-radius: ${CLUSTER_SIZE / 2}px;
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
  // 마지막으로 초점을 옮긴 장소. 고른 것은 아니지만 묶음에 숨지 않게 따로 둡니다.
  var focusedId = null;
  // 묶음 마커와 묶기 설정. 마지막으로 그릴 때의 값을 확대 단계가 바뀔 때도 씁니다.
  var clusters = [];
  var isClustering = false;
  var lastPadding = null;
  var clusterZoom = null;
  // 진행 중인 지도 이동의 프레임 번호. 없으면 null 입니다.
  var moveFrame = null;
  // 잠깐 옮기기(isTemporary) 전의 { center, zoom }. 없으면 null 입니다.
  var savedView = null;

  function stopMove() {
    if (moveFrame !== null) cancelAnimationFrame(moveFrame);
    moveFrame = null;
  }

  // 네이버의 panTo 는 가까울 때만 부드럽게 움직이고 멀면 건너뛰어, 직접 조금씩 옮깁니다.
  function slideTo(target) {
    stopMove();
    var from = map.getCenter();
    var startedAt = null;
    function step(now) {
      if (startedAt === null) startedAt = now;
      var progress = Math.min((now - startedAt) / ${MOVE_DURATION}, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      map.setCenter(
        new naver.maps.LatLng(
          from.lat() + (target.lat() - from.lat()) * eased,
          from.lng() + (target.lng() - from.lng()) * eased
        )
      );
      moveFrame = progress < 1 ? requestAnimationFrame(step) : null;
    }
    moveFrame = requestAnimationFrame(step);
  }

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
        (place.name
          ? '<span class="marker-label">' + escapeHtml(place.name) + '</span>'
          : '') +
        '</div>',
      size: new naver.maps.Size(diameter, diameter),
      anchor: new naver.maps.Point(diameter / 2, diameter / 2),
    };
  }

  // 장소 이름은 HTML 로 해석되지 않게 바꿔 넣습니다.
  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  // 고른 마커가 다른 마커에 가리지 않게 맨 위로 올립니다.
  function markerZIndex(place) {
    return isSelected(place) ? 100 : 0;
  }

  function isSelected(place) {
    return selectedIds.indexOf(place.id) !== -1;
  }

  // 일반 마커를 화면 거리로 묶습니다. 거리는 확대 단계에 따라 달라져, 지도가 멈출 때마다 다시 묶습니다.
  // 가장 가까이 본 단계에서는 더 벌릴 수 없으므로 묶지 않습니다.
  function applyClusters() {
    clusters.forEach(function (cluster) { cluster.setMap(null); });
    clusters = [];
    clusterZoom = map.getZoom();
    var canCluster = isClustering && map.getZoom() < ${MAX_FIT_ZOOM};
    var projection = map.getProjection();
    var groups = [];
    markers.forEach(function (item) {
      if (
        !canCluster ||
        item.isRoute ||
        isSelected(item.place) ||
        item.place.id === focusedId
      ) {
        showMarker(item.marker, true);
        return;
      }
      var point = projection.fromCoordToOffset(item.marker.getPosition());
      var group = groups.find(function (entry) {
        var dx = entry.point.x - point.x;
        var dy = entry.point.y - point.y;
        return dx * dx + dy * dy < ${CLUSTER_RADIUS * CLUSTER_RADIUS};
      });
      if (group) group.items.push(item);
      else groups.push({ point: point, items: [item] });
    });
    groups.forEach(function (group) {
      var isAlone = group.items.length === 1;
      group.items.forEach(function (item) { showMarker(item.marker, isAlone); });
      if (!isAlone) addCluster(group.items);
    });
  }

  // 보이는 상태가 달라질 때만 지도에 붙이거나 뗍니다.
  function showMarker(marker, isShown) {
    if ((marker.getMap() !== null) !== isShown) marker.setMap(isShown ? map : null);
  }

  function addCluster(items) {
    var positions = items.map(function (item) { return item.marker.getPosition(); });
    var cluster = new naver.maps.Marker({
      position: positions[0],
      map: map,
      icon: {
        content: '<div class="marker cluster">' + items.length + '</div>',
        size: new naver.maps.Size(${CLUSTER_SIZE}, ${CLUSTER_SIZE}),
        anchor: new naver.maps.Point(${CLUSTER_SIZE / 2}, ${CLUSTER_SIZE / 2}),
      },
    });
    naver.maps.Event.addListener(cluster, 'click', function () {
      fitTo(positions, lastPadding);
    });
    clusters.push(cluster);
  }

  // 네이버 지도 스크립트 바로 다음 <script> 에서 부릅니다.
  // (주소에 callback= 을 붙이면 naver.maps 가 만들어지기 전에 불려서 쓰지 않습니다)
  function initMap() {
    map = new naver.maps.Map('map', {
      center: new naver.maps.LatLng(37.5665, 126.978),
      zoom: 13,
      // 축척 막대와 저작권 글자는 끄고, 끌 수 없는 네이버 로고만 오른쪽 위에 둡니다.
      scaleControl: false,
      mapDataControl: false,
      logoControlOptions: { position: naver.maps.Position.TOP_RIGHT },
    });
    naver.maps.Event.once(map, 'init', function () {
      logoAnchor = document.createElement('div');
      map.controls[naver.maps.Position.TOP_RIGHT].push(logoAnchor);
      applyLogoTop();
    });
    // 옮기기만 하면 묶음은 그대로라, 확대 단계가 바뀐 때만 다시 묶습니다.
    naver.maps.Event.addListener(map, 'idle', function () {
      if (map.getZoom() !== clusterZoom) applyClusters();
    });
    // 손으로 끌면 진행 중인 이동을 멈춥니다.
    naver.maps.Event.addListener(map, 'dragstart', stopMove);
    send({ type: 'READY' });
  }

  // 로고와 같은 모서리에 넣은 빈 요소. 네이버에는 로고를 띄우는 옵션이 없어,
  // 이 요소로 모서리 칸(로고를 담은 요소)을 찾아 칸을 통째로 내립니다.
  var logoAnchor = null;
  // 로고를 위에서 띄우는 거리
  var logoTop = 0;
  // 지도 아래쪽이 덮인 높이. 처음 값을 받기 전에는 null 입니다.
  var coveredBottom = null;

  function applyLogoTop() {
    var corner = logoAnchor;
    while (corner && getComputedStyle(corner).position !== 'absolute') {
      corner = corner.parentElement;
    }
    // 지도 자체를 옮기지 않게, 지도 안쪽의 칸일 때만 내립니다.
    if (!corner || corner.contains(document.getElementById('map'))) return;
    corner.style.top = logoTop + 'px';
  }

  // RN 이 injectJavaScript 로 호출합니다. 지도가 아직 준비 중이면 값만 기억했다가 준비된 뒤 적용합니다.
  window.setLogoTop = function (top) {
    logoTop = top;
    applyLogoTop();
  };

  // RN 이 injectJavaScript 로 호출합니다.
  window.setCoveredBottom = function (bottom, keepsCenter) {
    var change = coveredBottom === null ? 0 : bottom - coveredBottom;
    coveredBottom = bottom;
    // 덮인 높이가 바뀐 만큼의 절반이 보이는 지도의 한가운데가 움직인 거리입니다.
    if (map && change !== 0 && !keepsCenter) map.panBy(new naver.maps.Point(0, change / 2));
  };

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

    // 맞출 위치를 따로 받았으면 그 위치들에, 아니면 그린 마커 모두에 맞춥니다.
    var path = options.fitPoints
      ? options.fitPoints.map(function (point) {
          return new naver.maps.LatLng(point.latitude, point.longitude);
        })
      : routePath.concat(pinPath);
    isClustering = options.cluster === true;
    lastPadding = options.padding;
    // 지도 위치를 그대로 두라고 했거나 맞출 곳이 없으면 움직이지 않습니다.
    if (options.fit && path.length > 0) {
      // 새로 맞춘 지도는 예전 위치로 되돌리지 않습니다.
      savedView = null;
      fitTo(path, options.padding);
    }
    applyClusters();
  };

  // 위치들이 모두 보이는 가장 가까운 확대 단계를 고르고, 그 가운데를 padding 을 뺀 영역의 가운데에 둡니다.
  // (네이버의 fitBounds 는 여백을 확대 단계가 바뀌기 전의 거리로 계산해, 시트처럼 큰 여백을 주면
  // 덜 띄워져 마커가 시트 뒤로 내려갑니다)
  function fitTo(path, padding) {
    stopMove();
    var projection = map.getProjection();
    var points = path.map(function (position) {
      return projection.fromCoordToOffset(position);
    });
    var xs = points.map(function (point) { return point.x; });
    var ys = points.map(function (point) { return point.y; });
    var left = Math.min.apply(null, xs);
    var right = Math.max.apply(null, xs);
    var top = Math.min.apply(null, ys);
    var bottom = Math.max.apply(null, ys);

    var size = map.getSize();
    var visibleWidth = size.width - padding.left - padding.right;
    var visibleHeight = size.height - padding.top - padding.bottom;
    // 한 단계 확대할 때마다 거리가 두 배가 됩니다. 장소가 하나면 거리가 0이라 가장 가까운 단계가 됩니다.
    var zoom = ${MAX_FIT_ZOOM};
    var scale = Math.pow(2, zoom - map.getZoom());
    while (
      zoom > map.getMinZoom() &&
      ((right - left) * scale > visibleWidth ||
        (bottom - top) * scale > visibleHeight)
    ) {
      zoom -= 1;
      scale /= 2;
    }

    map.setCenter(
      projection.fromOffsetToCoord(
        new naver.maps.Point(
          (left + right) / 2 + (padding.right - padding.left) / 2 / scale,
          (top + bottom) / 2 + (padding.bottom - padding.top) / 2 / scale
        )
      )
    );
    map.setZoom(zoom);
  }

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
    stopMove();
    map.setCenter(myPosition);
    map.setZoom(${MY_LOCATION_ZOOM});
  };

  // 잠깐 옮기기 전의 위치와 확대로 돌아갑니다. 옮긴 적이 없으면 아무것도 하지 않습니다.
  window.restoreView = function () {
    if (!map || !savedView) return;
    stopMove();
    // 상세를 닫으면 초점도 풀어 다시 묶이게 합니다.
    focusedId = null;
    applyClusters();
    if (map.getZoom() === savedView.zoom) {
      slideTo(savedView.center);
    } else {
      map.setCenter(savedView.center);
      map.setZoom(savedView.zoom);
    }
    savedView = null;
  };

  window.focusPlace = function (placeId, offsetY, isZoomKept, isTemporary) {
    if (!map) return;
    var item = markers.find(function (entry) {
      return entry.place.id === placeId;
    });
    if (!item) return;
    stopMove();
    // 확대를 그대로 두면 다시 묶을 계기가 없으므로 여기서 묶습니다.
    focusedId = placeId;
    applyClusters();
    // 이어서 다른 장소로 옮겨도 처음 위치를 남깁니다.
    if (isTemporary && !savedView) {
      savedView = { center: map.getCenter(), zoom: map.getZoom() };
    }
    var position = item.marker.getPosition();
    if (isZoomKept || map.getZoom() >= ${FOCUS_MIN_ZOOM}) {
      // 확대를 그대로 두라고 했거나 이미 가까우면 확대 없이 옮기기만 합니다. 같은 마커를 또 눌러도 움직이지 않습니다.
      var projection = map.getProjection();
      var point = projection.fromCoordToOffset(position);
      point.y += offsetY;
      slideTo(projection.fromOffsetToCoord(point));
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
    if (map) applyClusters();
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
