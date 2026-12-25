import { useEffect, useRef, useState } from 'react';

/** 요약 카드의 숫자와 막대가 함께 움직이는 시간 */
export const COUNT_UP_DURATION_MS = 650;

/**
 * 목표 숫자까지 부드럽게 올라가는 카운트업 값을 반환합니다.
 * trigger 가 undefined 이면 애니메이션 없이 목표 값을 그대로 반환합니다.
 * trigger 가 바뀌면 0 에서 다시 시작하고, 목표 값만 바뀌면 현재 표시 값에서 이어서 이동합니다.
 */
export function useCountUp(target: number, trigger?: number) {
  const isAnimated = trigger !== undefined;
  const [displayValue, setDisplayValue] = useState(isAnimated ? 0 : target);
  const currentValueRef = useRef(isAnimated ? 0 : target);
  const prevTriggerRef = useRef(trigger);

  useEffect(() => {
    if (!isAnimated) {
      currentValueRef.current = target;
      return;
    }

    const isTriggerChanged = prevTriggerRef.current !== trigger;
    prevTriggerRef.current = trigger;

    const from = isTriggerChanged ? 0 : currentValueRef.current;
    if (!isTriggerChanged && from === target) return;

    let frameId = 0;
    // requestAnimationFrame 타임스탬프와 performance.now() 기준이 다를 수 있어 첫 프레임 시각을 기준으로 삼습니다.
    let startTime: number | null = null;

    const tick = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;
      const progress =
        from === target
          ? 1
          : Math.min(Math.max(elapsed / COUNT_UP_DURATION_MS, 0), 1);
      // ease-out cubic: 초반에 빠르게 오르고 목표 값 근처에서 부드럽게 감속합니다.
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = Math.round(from + (target - from) * eased);

      currentValueRef.current = next;
      setDisplayValue(next);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  }, [target, trigger, isAnimated]);

  return isAnimated ? displayValue : target;
}
