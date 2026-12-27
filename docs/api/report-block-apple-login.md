# 신고·차단, Apple 로그인 API 명세

App Store 심사 지침 1.2(사용자 콘텐츠)와 4.8(로그인 서비스) 대응. 2026-12-27 작성. 신고·차단은 앱과 서버 모두 구현했다. 금칙어 검사, 회원 정지, 신고 웹훅, Apple 로그인은 아직이다.

공통 규칙은 기존과 같다: 경로는 `/api/v1`, 응답은 `{ code, message, data }`, JSON 필드는 snake_case.

## 1. 한눈에 보기

| 메서드 | 경로                             | 로그인 | 내용                          |
| ------ | -------------------------------- | ------ | ----------------------------- |
| POST   | `/reports`                       | 필요   | 신고                          |
| POST   | `/members/me/blocks`             | 필요   | 차단                          |
| GET    | `/members/me/blocks`             | 필요   | 차단 목록                     |
| DELETE | `/members/me/blocks/{member_id}` | 필요   | 차단 해제                     |
| POST   | `/members/login/apple`           | 불필요 | Apple 로그인 (처음이면 가입)  |
| POST   | `/members/apple/notifications`   | 불필요 | Apple이 보내는 계정 변경 알림 |

바뀌는 기존 동작: 글 저장 시 금칙어 검사, 차단한 사람의 채팅 푸시 제외, 정지 회원 로그인 차단, 탈퇴 시 Apple·카카오 연결 끊기.

새 에러 코드:

| 코드  | 이름                    | 메시지                                                       | 앱 동작                         |
| ----- | ----------------------- | ------------------------------------------------------------ | ------------------------------- |
| 40010 | `INAPPROPRIATE_CONTENT` | 부적절한 표현이 들어 있습니다.                               | 입력 내용을 남긴 채 메시지 표시 |
| 40104 | `INVALID_APPLE_TOKEN`   | Apple 로그인 정보가 유효하지 않습니다. 다시 로그인해 주세요. | 메시지 표시                     |
| 40306 | `SUSPENDED_MEMBER`      | 이용이 제한된 계정입니다.                                    | 문의 이메일과 함께 표시         |
| 40414 | `MESSAGE_NOT_FOUND`     | 메시지를 찾을 수 없습니다.                                   | 메시지 표시                     |
| 40908 | `ALREADY_REPORTED`      | 이미 신고한 글입니다.                                        | 메시지 표시                     |

## 2. 신고

### `POST /reports`

```json
{
  "target_type": "REVIEW",
  "target_id": 12,
  "trip_id": null,
  "content": null,
  "reason": "ABUSE",
  "detail": "욕설이 있어요"
}
```

| 필드                 | 설명                                                                                                                                     |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `target_type`        | `REVIEW`(장소 후기), `MESSAGE`(채팅·투표 메시지), `ASSISTANT_MESSAGE`(AI 답변)                                                           |
| `target_id`          | 후기·메시지 id. `ASSISTANT_MESSAGE`는 null                                                                                               |
| `trip_id`, `content` | `ASSISTANT_MESSAGE`일 때만 필수. AI 답변은 응답에 id가 없어 신고한 답변 내용을 받는다. `content`는 최대 5000자. 다른 종류에서는 무시한다 |
| `reason`             | `SPAM`(광고·도배), `ABUSE`(욕설·괴롭힘), `HATE`(혐오), `SEXUAL`(음란), `PRIVACY`(개인정보), `FALSE_INFO`(거짓 정보), `ETC`(기타)         |
| `detail`             | 선택. 최대 500자                                                                                                                         |

응답 `20100`, `data`는 신고 id.

| 상황                                           | 코드                                |
| ---------------------------------------------- | ----------------------------------- |
| 필수 값 누락, 내 글 신고, `SYSTEM` 메시지 신고 | 40000                               |
| 후기가 없음 / 메시지가 없음                    | 40408 / 40414                       |
| 그 메시지나 AI 대화가 있는 여행의 멤버가 아님  | `getActiveTripMember()`의 기존 코드 |
| 같은 글을 다시 신고                            | 40908                               |

서버 처리:

- **글 내용과 작성자를 신고 행에 복사한다.** 작성자가 글을 고치거나 지워도 확인할 수 있어야 한다. 클라이언트가 보낸 내용은 `ASSISTANT_MESSAGE`에서만 쓴다.
- 커밋된 뒤 팀 채널(Slack·Discord 웹훅 등)에 신고 id, 종류, 사유만 보낸다. 글 내용과 회원 정보는 보내지 않는다. 전송이 실패해도 신고는 저장한다.

## 3. 차단

차단은 한 방향이다. 차단당한 사람에게는 알리지 않는다.

### `POST /members/me/blocks`

```json
{ "member_id": 7 }
```

응답 `20100`, `data`는 null. 이미 차단했어도 성공이다. 나 자신이면 40000, 없는 회원이면 40401.

### `GET /members/me/blocks`

최근에 차단한 순서. 없으면 빈 배열.

```json
[{ "member_id": 7, "nickname": "여행자", "created_at": "2026-12-27T12:30:00" }]
```

### `DELETE /members/me/blocks/{member_id}`

응답 `20000`, `data`는 null. 차단하지 않은 회원이어도 성공이다.

### 차단하면 달라지는 것

| 대상                         | 처리하는 곳                                                          |
| ---------------------------- | -------------------------------------------------------------------- |
| 장소 후기                    | **앱**: 응답의 `member_id`가 차단 목록에 있으면 숨긴다               |
| 채팅 (이전 메시지·실시간)    | **앱**: 위와 같다                                                    |
| 채팅 푸시                    | **서버**: `getChatPushMessages()`에서 보낸 사람을 차단한 회원을 뺀다 |
| 투표·지출·정산·코스, 그 알림 | 그대로 둔다. 숨기면 같은 여행의 금액과 일정이 맞지 않는다            |

채팅을 앱에서 거르는 이유: 실시간 메시지는 `/topic/trips/{trip_id}/messages` 하나로 모두에게 같이 가서 서버가 받는 사람별로 뺄 수 없다. 이전 메시지만 서버가 빼면 두 곳의 규칙이 달라진다. 후기도 같은 방식으로 맞춘다. **후기·채팅 조회 API는 바꾸지 않는다.**

## 4. 금칙어 검사

걸리면 저장하지 않고 40010을 준다.

- 후기 작성·수정, 채팅 메시지, 투표 제목·항목, 여행 이름, 닉네임(가입·수정)
- 채팅은 STOMP이므로 기존 `/user/queue/chat-errors`로 나간다.
- 카카오·Apple에서 받은 닉네임이 걸리면 에러 대신 기본값 "여행자"로 저장한다. 그러지 않으면 로그인할 수 없다.
- 단어는 리소스 파일로 두고, 소문자로 바꾸고 공백·특수문자를 뺀 뒤 비교한다. "시발점"처럼 정상 단어가 걸리지 않게 예외 단어 목록도 둔다.

## 5. Apple 로그인

### `POST /members/login/apple`

```json
{ "authorization_code": "c1a2b3...", "nickname": "길동 홍" }
```

| 필드                 | 설명                                                                                                                                                |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `authorization_code` | 필수. 앱이 Apple에서 받은 값. **5분 안에 한 번만** 쓸 수 있다                                                                                       |
| `nickname`           | 선택. Apple은 이름을 처음 로그인할 때만 주므로 이후에는 null. 새로 가입할 때만 쓴다. 비었으면 "여행자", 20자를 넘으면 자른다(`toNickname()` 재사용) |

응답은 `/members/login/kakao`와 같다(`member_id`, `nickname`, `access_token`, `refresh_token`).

| 상황                                                           | 코드              |
| -------------------------------------------------------------- | ----------------- |
| Apple이 `invalid_grant`로 답함 (만료, 이미 씀), 토큰 확인 실패 | 40104             |
| Apple 장애, `invalid_client` 같은 우리 설정 오류               | 50200 (로그 남김) |
| 정지된 회원                                                    | 40306             |

이메일은 요청하지도 저장하지도 않는다. 카카오 회원처럼 `email`이 null이다. 이메일로 기존 계정과 합치지 않는다.

서버 처리 (`KakaoClient`처럼 `AppleClient`를 둔다):

1. `POST https://appleid.apple.com/auth/token`을 `application/x-www-form-urlencoded`로 부른다. `client_id`, `client_secret`, `code`, `grant_type=authorization_code`. `redirect_uri`는 보내지 않는다.
2. 응답의 `id_token`에서 `iss`가 `https://appleid.apple.com`, `aud`가 `com.kostatraveltogether`, `exp`가 지금 이후인지 확인한다.
3. `sub`로 회원을 찾고, 없으면 만든다. 동시 가입은 카카오와 같이 UNIQUE 제약으로 처리한다.
4. 응답의 `refresh_token`을 회원에 저장한다(로그인할 때마다 새 값으로). 탈퇴할 때 필요하다. 응답·로그에 남기지 않는다.

앱의 `identityToken` 대신 `authorization_code`만 받는 이유: 서버가 Apple에서 직접 `id_token`을 받으므로 앱이 보낸 토큰을 따로 검증할 필요가 없고, 코드는 한 번만 쓸 수 있어 가로챈 값을 다시 쓸 수도 없다.

`client_secret`은 `.p8` 키로 서명한 JWT다(`jjwt` 사용).

- 헤더: `alg`=`ES256`, `kid`=Key ID
- 본문: `iss`=Team ID, `iat`, `exp`(최대 6개월. 요청마다 5분짜리로 만들면 충분), `aud`=`https://appleid.apple.com`, `sub`=`com.kostatraveltogether`

### `POST /members/apple/notifications`

사용자가 Apple 설정에서 연결을 끊거나 Apple 계정을 지우면 Apple이 부른다.

```json
{ "payload": "<Apple이 서명한 JWT>" }
```

- 누구나 부를 수 있는 주소이므로 **서명을 꼭 확인한다.** 공개키는 `https://appleid.apple.com/auth/keys`에서 `kid`로 찾고, `iss`와 `aud`도 확인한다. 실패하면 40104.
- `events`는 JSON 문자열로 올 수도 있으니 두 형식을 모두 읽는다.

| `events.type`                     | 처리                                                                                                            |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `consent-revoked`                 | 저장한 Apple 토큰과 우리 리프레시 토큰을 지운다(로그아웃). 기록은 남기고, 다시 로그인하면 같은 `sub`로 이어진다 |
| `account-deleted`                 | 회원 탈퇴 처리                                                                                                  |
| `email-enabled`, `email-disabled` | 이메일을 저장하지 않으므로 무시                                                                                 |

없는 회원이어도 200을 준다. 우리가 탈퇴 처리를 한 뒤에도 알림이 올 수 있다.

Apple은 2026-01-01부터 한국 개발자가 웹사이트용 **Services ID**를 등록·수정할 때 이 주소를 요구한다([공지](https://developer.apple.com/news/?id=j9zukcr6)). 우리는 앱에서만 쓰므로 공지 문구로는 의무 대상이 아닌 것으로 보이지만, 확실하지 않아 만들어 두기를 권한다.

### 탈퇴 (`DELETE /members/me`, 요청·응답은 그대로)

탈퇴 전에 값을 꺼내 두고, 커밋된 뒤 연결을 끊는다. 실패하면 몇 번 다시 시도하고 로그를 남긴다. 외부 장애로 탈퇴가 막히지는 않게 한다.

- Apple: `POST https://appleid.apple.com/auth/revoke` — `client_id`, `client_secret`, `token`, `token_type_hint=refresh_token`
- 카카오: `POST https://kapi.kakao.com/v1/user/unlink` — 헤더 `Authorization: KakaoAK {어드민 키}`, 본문 `target_id_type=user_id`, `target_id={카카오 회원번호}`

## 6. 정지

`member.suspended_at`이 있으면 정지된 회원이다.

- 이메일·카카오·Apple 로그인: 40306. 이메일 로그인은 비밀번호를 확인한 뒤에 준다.
- 토큰 재발급: 기존 40103. 앱이 이미 이 코드로 로그아웃하므로 앱을 고칠 필요가 없다.
- `JwtAuthenticationFilter`와 STOMP CONNECT: 탈퇴 회원처럼 인증하지 않는다.

관리 화면은 만들지 않고 DB에서 직접 처리한다. 신고는 **24시간 안에** 확인한다.

- 후기: 삭제한다(칩 선택을 먼저 지운다).
- 채팅: `content`를 "운영 정책에 따라 삭제된 메시지입니다."로 바꾼다.
- 회원: `suspended_at`에 시각을 넣는다.
- 신고: `handled_at`에 시각을 넣는다. 이용약관 제10·12조에 따라 작성자에게 이유를 알린다.

## 7. DB

ERD Cloud를 먼저 고친다.

```sql
ALTER TABLE member ADD COLUMN IF NOT EXISTS apple_id VARCHAR(255) UNIQUE;
ALTER TABLE member ADD COLUMN IF NOT EXISTS apple_refresh_token TEXT;
ALTER TABLE member ADD COLUMN IF NOT EXISTS suspended_at TIMESTAMP;

CREATE TABLE IF NOT EXISTS member_block (
    member_block_id   BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    member_id         BIGINT    NOT NULL REFERENCES member (member_id),
    blocked_member_id BIGINT    NOT NULL REFERENCES member (member_id),
    created_at        TIMESTAMP NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP NOT NULL DEFAULT now(),
    UNIQUE (member_id, blocked_member_id)
);

-- target_id에는 FK를 걸지 않는다. 글이나 여행이 지워져도 신고는 남아야 한다
CREATE TABLE IF NOT EXISTS report (
    report_id          BIGINT GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    member_id          BIGINT      NOT NULL REFERENCES member (member_id),
    reported_member_id BIGINT      REFERENCES member (member_id),
    target_type        VARCHAR(30) NOT NULL,
    target_id          BIGINT,
    content            TEXT        NOT NULL,
    reason             VARCHAR(20) NOT NULL,
    detail             VARCHAR(500),
    handled_at         TIMESTAMP,
    created_at         TIMESTAMP   NOT NULL DEFAULT now(),
    updated_at         TIMESTAMP   NOT NULL DEFAULT now(),
    UNIQUE (member_id, target_type, target_id)
);
```

`report.member_id`는 신고한 회원, `reported_member_id`는 글 작성자다(AI 답변은 null). AI 답변은 `target_id`가 null이라 중복 제약에 걸리지 않는다.

## 8. 기존 코드에서 꼭 고칠 곳

- [ ] `Member.isWithdrawn()`: `appleId == null` 조건을 더한다. **빠뜨리면 Apple 회원은 이메일과 카카오 번호가 없어 탈퇴한 회원으로 판단되고, 로그인해도 모든 요청이 401이 된다.**
- [ ] `Member.withdraw()`: `appleId`, `appleRefreshToken`도 지운다.
- [x] `MemberWithdrawalServiceImpl`: 탈퇴한 회원이 만든 차단 목록을 지운다. 그 회원을 향한 차단은 남긴다(후기가 남아 있으므로).
- [ ] `SecurityConfig`: `/members/login/apple`, `/members/apple/notifications`를 `permitAll`에 더한다.
- [ ] `StompAuthChannelInterceptor`: 정지 회원의 CONNECT를 거절한다.

## 9. 환경 변수와 콘솔 설정

| 키                   | 값                             |
| -------------------- | ------------------------------ |
| `APPLE_CLIENT_ID`    | `com.kostatraveltogether`      |
| `APPLE_TEAM_ID`      | Apple Developer의 Team ID      |
| `APPLE_KEY_ID`       | Sign in with Apple 키의 Key ID |
| `APPLE_PRIVATE_KEY`  | `.p8` 내용 (비밀)              |
| `KAKAO_ADMIN_KEY`    | 카카오 앱의 어드민 키 (비밀)   |
| `REPORT_WEBHOOK_URL` | 신고 알림을 받을 주소 (비밀)   |

모두 서버에만 둔다. Apple Developer에서 할 일:

1. Identifiers → `com.kostatraveltogether` → **Sign in with Apple** 켜기
2. 같은 화면에 알림 주소 등록: `https://{서버 주소}/api/v1/members/apple/notifications`
3. Keys → Sign in with Apple 키 만들기. `.p8`은 **한 번만** 내려받을 수 있다.

## 10. 앱에서 할 일

- `expo-apple-authentication` 설치, `ios.usesAppleSignIn: true`와 플러그인 추가. 네이티브 라이브러리라 팀에 먼저 공유하고 새 빌드를 만든다.
- iOS에서만 Apple 공식 버튼을 보여 준다. 이름(`FULL_NAME`)만 요청하고, 취소(`ERR_REQUEST_CANCELED`)는 에러로 보이지 않게 한다.
- Expo Go는 앱 식별자가 달라 서버 확인에 실패한다. 개발 빌드로 시험한다.
- 후기·채팅·AI 답변에 신고, 후기·채팅에 차단 메뉴. 차단하면 바로 숨긴다.
- 마이페이지에 차단 목록, 이용약관, 개인정보처리방침.
- 비밀번호가 없는 Apple 회원에게 비밀번호 변경 메뉴를 숨긴다(카카오 회원과 같은 조건).
- `error-code.ts`에 1번의 코드를 더한다.

## 11. 팀에서 정할 것

- 신고 기록 보관 기간. 개인정보 수집·이용 동의서와 처리방침에 신고·차단 기록, Apple 회원 식별값과 함께 적어야 한다.
- 신고 알림을 받을 채널과 24시간 안에 확인할 담당자.
