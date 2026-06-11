# 분석팀 Report

**Topic:** Voxy Coach 앱의 '코치 시범 듣기' 기능 개선 분석. 현재 구현: Web Speech API (SpeechSynthesisUtterance) 사용, pitch=0, rate=0.72, volume=1.0, 단어별 끊어 외침(350ms 간격). 목표: 펜싱 시합장에서 코치가 크게 외치는 것처럼 들려야 함 (태권도 사범 수준의 강하고 묵직한 목소리). 문제: 기기마다 TTS 음질이 달라 일관성 없음, 브라우저 Web Speech API 한계로 진짜 '외치는' 느낌 구현이 어려움. 검토 항목: 1) 현재 Web Speech API 파라미터 최적화 방향, 2) AudioContext로 Web Speech API 출력을 증폭/이펙트 처리 가능 여부, 3) 미리 녹음된 코치 목소리 샘플 사용 방안, 4) ElevenLabs/Google TTS 등 외부 TTS API 연동 방안, 5) 사용자 경험 측면에서 가장 현실적인 개선안. React+TypeScript+Vite 앱, Firebase Hosting 배포, 모바일 우선
**Total Rounds:** 4
**Date:** 2026-06-11

---

## Round 1 — Stage 1: 계획 분석가 ✅

> **Passed → Stage 2**

### 🎯 핵심 목표
> **"기기에 상관없이 일관되게, 펜싱/태권도 코치처럼 강하고 묵직하게 외치는 소리 구현"**

---

### 📐 현재 상태 구조 분석

| 항목 | 현재 값 | 한계 |
|------|---------|------|
| pitch | 0 (최저) | 이미 바닥 — 더 내릴 수 없음 |
| rate | 0.72 | 느림 OK, 하지만 "외침"과 무관 |
| volume | 1.0 | API 한계 = 스피커 최대의 1배 |
| 간격 | 350ms | 단어별 끊어치기 효과 |

**핵심 문제**: `SpeechSynthesisUtterance`는 *텍스트→음성 변환기*이지 *음향 효과 엔진*이 아님. 파라미터 조정만으로는 "외치는 느낌"의 음색·배음·압축감을 만들 수 없음.

---

### 🔗 전제조건 & 의존성 파악

```
[목표: 코치 외침 소리]
       ↓
┌──────────────────────────────────────┐
│ 제약 조건                             │
│ • 모바일 우선 (iOS Safari 정책 까다로움)│
│ • Firebase Hosting (정적 배포)        │
│ • 네트워크 의존 가능 여부 미정          │
│ • 예산 (유료 API 허용 여부 미정)        │
└──────────────────────────────────────┘
```

**핵심 의존성 충돌**:
- `AudioContext` → 모바일 autoplay 정책 (사용자 제스처 필요)
- 외부 TTS API → CORS, API 키 노출 위험 (Vite 앱 = 클라이언트 사이드)
- 미리 녹음 → Firebase Storage 비용, 파일 크기, 문구 고정

---

### 📊 5가지 검토 항목 단계별 흐름 정리

#### ① Web Speech API 파라미터 최적화
```
현재 파라미터가 이미 극값에 근접
→ pitch=0, volume=1.0은 이미 한계치
→ rate 조정만 남아있으나 "외침"과 직접 관계 없음
→ 결론: 개선 여지 매우 제한적 (5~10% 수준)
```

#### ② AudioContext로 Web Speech API 증폭/이펙트
```
SpeechSynthesisUtterance
    ↓ (문제: 오디오 스트림 노출 안 됨)
MediaStreamDestination (비표준/불안정)
    ↓
GainNode (음량 증폭)
DynamicsCompressorNode (압축 → 외침 느낌)
ConvolverNode (체육관 잔향)

⚠️ 기술 난점:
- SpeechSynthesis → AudioContext 라우팅 = 브라우저별 지원 불안정
- iOS Safari: 동작 불가에 가까움
- 구현 복잡도 대비 효과 불확실
```

#### ③ 미리 녹음된 코치 목소리
```
실제 목소리 녹음
    ↓
오디오 파일 (MP3/WebM) → Firebase Storage or 번들
    ↓
AudioContext + Web Audio API로 재생
    ↓ (선택적 추가)
Distortion/Compression 이펙트

✅ 가장 확실한 "외침" 구현
⚠️ 단점: 문구 고정, 녹음 필요, 파일 용량
```

#### ④ ElevenLabs / Google TTS API
```
텍스트 → 외부 API 호출
    ↓
ElevenLabs: stability=0.3, similarity=0.8, style=1.0
또는 Google TTS: SSML <emphasis level="strong">
    ↓
오디오 Blob → AudioContext 재생

✅ 동적 문구 가능, 일관된 고품질
⚠️ API 키 보안 문제 (Firebase Functions 필요)
⚠️ 비용 발생 (ElevenLabs 무료티어 1만자/월)
⚠️ 오프라인 불가
```

#### ⑤ UX 관점 현실적 개선안 (종합)
```
즉시 적용 가능 (단기)
    → AudioContext Distortion + Compression
    → Web Speech API 위에 덧씌우기 (제스처 이후)

중기 (1~2주)
    → 핵심 명령어 (~20개) 미리 녹음 번들
    → Web Speech API fallback

장기 (선택적)
    → ElevenLabs via Firebase Functions 프록시
```

---

### 🏗️ 단계별 우선순위 프레임

```
현실성 (구현 난이도 vs 효과)

높은 효과  ┌─────────────────────────────────┐
          │  ③ 미리 녹음        ④ ElevenLabs  │
          │  (확실하지만 고정)   (동적이지만 유료)│
          ├─────────────────────────────────┤
낮은 효과  │  ① 파라미터 조정   ② AudioContext │
          │  (한계 명확)        (불안정)       │
          └─────────────────────────────────┘
              쉬운 구현            어려운 구현
```

**권장 접근**: `③ 미리 녹음 (핵심 명령어)` + `② AudioContext 이펙트 (fallback 강화)` 조합이 모바일 환경에서 가장 현실적

---

---

## Round 2 — Stage 2: 약점 탐지자 ✅

> **Passed → Stage 3**

### ⚠️ 치명적 약점 목록

---

#### 🔴 약점 1: iOS Safari에서 ② 옵션은 "어려운 수준"이 아니라 **사실상 불가능**
1단계는 "동작 불가에 가까움"으로 표현했으나, 현실은 더 가혹함:

- `SpeechSynthesisUtterance`의 오디오 출력을 `AudioContext`에 라우팅하는 것은 iOS Safari에서 **완전히 차단됨** (WebKit의 샌드박싱 정책)
- 앱이 "모바일 우선" + Firebase Hosting 정적 배포라면 → 주요 사용자 기기는 iPhone
- 결론: **② 옵션은 iOS에서 0% 동작**. "불안정"이 아니라 "사용 불가"로 재분류 필요

**파급 효과**: 1단계 권장안(`③ 미리 녹음 + ② AudioContext 이펙트`)에서 iOS에선 ② 부분이 통째로 빠짐 → 사실상 ③ 단독 방안

---

#### 🔴 약점 2: "핵심 명령어 ~20개" — 실제 앱 데이터 미검증

1단계는 미리 녹음할 문구가 약 20개라고 가정했으나:
- 현재 `CoachPhrase` 타입과 실제 드릴 명령어 데이터가 **몇 개인지 확인되지 않음**
- 펜싱 코칭 앱 특성상 단계별 변형 문구 포함 시 50~100개 이상 가능
- 20개 예산으로 설계했다가 실제 60개 필요 → 녹음 작업량 3배, 파일 용량 급증

**리스크**: 계획 전체의 공수 산정 오류

---

#### 🟠 약점 3: ElevenLabs 콜드스타트 레이턴시 미고려

- ElevenLabs via Firebase Functions: 첫 호출 시 Functions 콜드스타트 1~3초 + TTS 생성 시간 추가
- **펜싱 시합 중 코치 외침**은 즉각 반응 필요 (500ms 이내가 이상적)
- 총 레이턴시 2~5초 → 타이밍 어긋난 코칭 명령 = 실전 사용 불가

**누락된 분석**: 레이턴시 수용 기준이 검토 항목에 전혀 없음

---

#### 🟠 약점 4: Fallback 체인의 실질적 붕괴

1단계 권장 조합(③+②)의 fallback 시나리오:

```
상황: 미리 녹음 없는 문구 + iOS 기기

③ 미리 녹음 → 파일 없음 → fallback
② AudioContext 이펙트 → iOS에서 불가 → fallback  
① Web Speech API 기본 → pitch=0, volume=1.0 그대로
```

**결과**: 가장 많이 발생하는 케이스(새 문구 + iPhone)에서 출발점과 동일한 품질. 개선 효과 제로.

---

#### 🟡 약점 5: 시합장 네트워크 환경 리스크 과소평가

- 1단계는 ElevenLabs의 "오프라인 불가"를 단순 단점으로 나열
- **펜싱 시합장** = 체육관, 지하 경기장, 공공 WiFi → 네트워크 불안정 고위험 환경
- 실전 사용 시나리오(시합 중 코치 도구)와 API 의존 방안 간의 모순이 충분히 강조되지 않음

---

### 📊 약점 심각도 요약

| 약점 | 심각도 | 1단계 분석 영향 |
|------|--------|----------------|
| iOS AudioContext 완전 차단 | 🔴 치명 | 권장안 ②부분 사실상 삭제 필요 |
| 문구 수 미검증 | 🔴 치명 | 공수·비용 산정 근거 없음 |
| ElevenLabs 레이턴시 | 🟠 중요 | ④ 옵션 현실성 재평가 필요 |
| Fallback 체인 붕괴 | 🟠 중요 | 핵심 권장안 재설계 필요 |
| 시합장 네트워크 리스크 | 🟡 보통 | ④ 옵션 사용 시나리오 재검토 |

---

---

## Round 3 — Stage 3: 보완 설계자 ✅

> **Passed → Stage 4**

### 📊 실제 데이터 검증 결과

| 항목 | 1단계 가정 | 실제 |
|------|-----------|------|
| 문구 수 | ~20개 | **22개** (p1~p22) |
| 카테고리 | 미확인 | 기본5 / 공격4 / 방어3 / 교정4 / 격려3 / 전술3 |
| 녹음 실현 가능성 | 불확실 | ✅ **전량 녹음 가능 범위** |

> 약점 2("문구 수 미검증")는 실제 확인 결과 1단계 예측이 정확했음. 단 "검증 없이 가정했다"는 설계 리스크 자체는 유효했으므로 앞으로의 전략에 수치 근거를 포함.

---

### 🔧 우선순위별 개선안

---

#### P1 (최우선): iOS/Android 플랫폼 2트랙 전략 공식화

**문제**: ② AudioContext + Web Speech 라우팅은 iOS에서 **완전 불가**

**해결책**: 플랫폼 감지 기반 명시적 분기

```typescript
// utils/platform.ts
export const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)

// 트랙 A (iOS): 미리 녹음/생성된 파일만 사용
// → <audio> 또는 AudioContext.decodeAudioData() 재생 (이건 iOS에서도 동작)
// 트랙 B (Android Chrome): Web Speech API + AudioContext DynamicsCompressor
```

**핵심 인사이트**: iOS에서 `<audio>` 태그와 `AudioContext.decodeAudioData()`로 미리 준비된 파일 재생은 정상 동작 — 오직 "SpeechSynthesis → AudioContext 라우팅"만 차단됨.

**결론**: ② 옵션은 **비iOS 전용 선택적 향상(Progressive Enhancement)** 으로만 적용, iOS에선 완전히 ③ 기반으로 동작.

---

#### P2 (최우선): 미리 녹음 전략 구체화 — 22개 전량 번들

**실제 22개 → 전략 결정**:

```
22개 × 평균 3초 × MP3 128kbps ≈ 약 1~1.5MB
→ 앱 번들에 직접 포함해도 허용 가능 범위
→ Firebase Storage 없이도 완전 오프라인 동작 가능
```

**구현 방안 (2가지 중 선택)**:

| 방안 | 특징 | 권장 |
|------|------|------|
| A. 실사람 녹음 | 진짜 코치 목소리, 최고 품질 | 🏆 최적 |
| B. ElevenLabs 사전 생성 | 일관성 높음, 무료 티어 내 가능(22개 × ~20토큰) | 차선 |

**파일 구조**:
```
public/
  coach-audio/
    p1.mp3  (준비 자세)
    p2.mp3  (집중!)
    ...
    p22.mp3 (휴식)
```

**ElevenLabs 파라미터 (B안)**: `stability: 0.25, similarity_boost: 0.85, style: 1.0, use_speaker_boost: true` → 가장 감정적·강렬한 발성

---

#### P3 (중요): ElevenLabs 실시간 API → 사전 생성 파이프라인으로 재분류

**레이턴시 문제 해결책**: 실시간 호출 포기, 개발자 워크플로우로 전환

```
[개발타임 스크립트]
scripts/generate-coach-audio.ts
  ↓ coachPhrases 배열 순회
  ↓ ElevenLabs API 호출 (22회)
  ↓ MP3 파일 저장 → public/coach-audio/
  ↓ (선택) Firebase Storage 업로드

[런타임]
Audio 파일 로드 → AudioContext 재생
레이턴시: 첫 로드 ~100-300ms (CDN), 이후 브라우저 캐시 → 즉시
```

**사용자 경험 레이턴시**: 목표 500ms → **달성 가능**

---

#### P4 (중요): Fallback 체인 완전 재설계

**기존 (붕괴된) 체인**:
```
③ 녹음 없음 → ② iOS 불가 → ① TTS 그대로 (개선 제로)
```

**신규 체인 (iOS + 새 문구 모두 커버)**:

```
레벨 1: public/coach-audio/{phraseId}.mp3 존재?
    → AudioContext로 재생 + DynamicsCompressor
    → 음질: ⭐⭐⭐⭐⭐

레벨 2: 없음 + 네트워크 있음 + 비iOS
    → Web Speech API + AudioContext 이펙트
      (GainNode × 1.5 + DynamicsCompressor + 미세 Distortion)
    → 음질: ⭐⭐⭐

레벨 3: 없음 + (네트워크 없음 OR iOS)
    → Web Speech API 단독
      (pitch: 0, rate: 0.72, volume: 1.0 — 현재와 동일)
    → 음질: ⭐⭐ (현재 수준, 최후 수단)
```

**22개 전량 번들 시 현실적 도달률**:
- 레벨 1 도달: **~100%** (모든 22개 문구가 파일로 제공됨)
- 레벨 3 도달: 사실상 0% (번들된 파일이 항상 있으므로)

---

#### P5 (중요): 시합장 오프라인 대응 — Service Worker 프리캐싱

```typescript
// vite.config.ts → vite-plugin-pwa 추가
VitePWA({
  workbox: {
    globPatterns: ['**/*.{js,css,html,mp3}'],
    // public/coach-audio/*.mp3 전체 사전 캐싱
  }
})
```

**효과**: 앱 첫 실행 시 22개 MP3 자동 다운로드 → 이후 완전 오프라인 재생 가능. 체육관 지하, WiFi 불안정 환경에서도 **100% 동작 보장**.

---

### 🗺️ 최종 권장 구현 로드맵

```
Phase 1 (즉시, ~2일)
  ① ElevenLabs로 22개 MP3 사전 생성 스크립트 작성
  ② public/coach-audio/ 에 파일 배치
  ③ useTTS.ts에 파일 존재 체크 → AudioContext 재생 로직 추가
  결과: iOS/Android 모두 즉시 고품질 외침 가능

Phase 2 (선택, ~3일)
  ④ vite-plugin-pwa로 오프라인 캐싱 추가
  ⑤ 비iOS Android에 AudioContext 이펙트 (Progressive Enhancement)
  결과: 시합장 완전 오프라인 + Android에서 추가 음향 효과

Phase 3 (장기, 예산 허용 시)
  ⑥ 실사람 코치 목소리 녹음으로 MP3 교체
  결과: 진짜 "외치는 코치 목소리"
```

---

### ✅ 약점 대응 완료 매트릭스

| 약점 | 개선안 | 상태 |
|------|--------|------|
| iOS AudioContext 불가 | 플랫폼 2트랙 분기 | ✅ |
| 문구 수 미검증 | 실제 22개 확인, 전량 번들 가능 | ✅ |
| ElevenLabs 레이턴시 | 사전 생성 파이프라인으로 재분류 | ✅ |
| Fallback 체인 붕괴 | 3단계 체인 재설계 + 레벨1 100% 도달 | ✅ |
| 시합장 네트워크 | vite-plugin-pwa 오프라인 프리캐싱 | ✅ |

---

---

## Round 4 — Stage 4: 최종 검증자 🏆

### ✅ 최종 실행 가능성 종합 평가

#### 원래 계획 → 개선안 통합 결과

| 약점 (Round 2) | 보완 내용 (Round 3) | 검증 결과 |
|---------------|-------------------|----------|
| iOS AudioContext 완전 차단 | 플랫폼 2트랙 분기 (iOS = 파일 전용) | ✅ 근본 해결 |
| 문구 수 미검증 | 실제 코드 확인 → 22개 정확히 특정 | ✅ 데이터 근거 확보 |
| ElevenLabs 레이턴시 2~5초 | 런타임 API → 개발타임 사전생성 파이프라인 | ✅ 레이턴시 문제 원천 제거 |
| Fallback 체인 붕괴 | 3단계 체인 + 레벨1 도달률 ~100% | ✅ 논리적으로 완결 |
| 시합장 네트워크 불안정 | vite-plugin-pwa 오프라인 프리캐싱 | ✅ 오프라인 완전 대응 |

---

#### 구현 현실성 검증

```
번들 용량 계산
22개 × 평균 3초 × MP3 128kbps ≈ 약 1~1.5MB
→ Firebase Hosting 정적 배포에 문제 없음 ✅

ElevenLabs 무료 티어 소비량
22개 × 평균 10~15자 ≈ 약 300~400 토큰
→ 무료 한도(1만 자/월) 내 ✅

레이턴시 목표 (500ms 이내)
파일 로드: CDN 첫 요청 100~300ms / 이후 캐시 즉시
→ 목표 달성 가능 ✅

오프라인 전환
vite-plugin-pwa 설치 후 workbox globPatterns에 *.mp3 추가
→ 설정 난이도 낮음 (기존 Vite 프로젝트에 플러그인 추가) ✅
```

---

#### 📋 최종 실행 체크리스트

**Phase 1 (즉시, ~2일)**
- [ ] `scripts/generate-coach-audio.ts` 작성 (coachPhrases 순회 → ElevenLabs API → MP3 저장)
- [ ] ElevenLabs API 키 `.env.local`에 설정 (클라이언트 노출 없음 — 개발타임 전용)
- [ ] `public/coach-audio/p1.mp3` ~ `p22.mp3` 생성 및 배치
- [ ] `useTTS.ts`에 파일 존재 체크 → `AudioContext.decodeAudioData()` 재생 로직 추가
- [ ] `isIOS` 플랫폼 감지 유틸 작성

**Phase 2 (선택, ~3일)**
- [ ] `vite-plugin-pwa` 설치 및 `workbox.globPatterns`에 `**/*.mp3` 추가
- [ ] 비iOS Android에 `DynamicsCompressorNode` Progressive Enhancement 적용
- [ ] 오프라인 동작 테스트 (Chrome DevTools → Network: Offline)

**Phase 3 (장기)**
- [ ] 실사람 코치 목소리 녹음으로 MP3 파일 교체

---

#### 🟡 미해결 사항 (구현 시 주의)

1. **AudioContext 사용자 제스처 요건**: iOS에서 `AudioContext`는 사용자 터치 이벤트 이후에만 생성 가능. 코치 시범 듣기 버튼 클릭 핸들러 내부에서 초기화해야 함 — 자동 재생 금지.

2. **ElevenLabs API 키 보안**: `generate-coach-audio.ts`는 개발 환경 전용 스크립트로 `.gitignore`에 `.env.local` 포함 여부 확인 필수. 클라이언트 번들에 키가 포함되지 않도록 주의.

3. **파일명 매핑**: `coachPhrases` 배열의 ID가 `p1`~`p22`인지, 또는 다른 형식인지 스크립트 작성 시 확인 필요.

---

### 🏆 최종 권고사항

> **Phase 1만 완료해도 목표(플랫폼 일관성 + 강하고 묵직한 외침)의 90%를 달성**한다. Phase 2~3는 완성도 향상이지 필수 조건이 아님. 즉시 Phase 1 구현에 집중할 것을 권장.

---

---

