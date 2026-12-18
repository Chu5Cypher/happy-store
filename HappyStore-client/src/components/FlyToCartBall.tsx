// #region Imports & Types
import { useEffect, useRef } from 'react';

export interface FlyBallTask {
  id: number;
  startX: number;
  startY: number;
}

interface FlyToCartBallProps {
  tasks: FlyBallTask[];
  onComplete: (id: number) => void;
}
// #endregion

// #region Single Flying Ball
function SingleFlyBall({
  task,
  onComplete,
}: {
  task: FlyBallTask;
  onComplete: (id: number) => void;
}) {
  const ballRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ballRef.current;
    if (!el) return;

    const targetEl = document.querySelector(
      '[data-cart-target="true"], .site-header__cart-btn'
    ) as HTMLElement | null;

    const targetRect = targetEl?.getBoundingClientRect();
    const endX = targetRect
      ? targetRect.left + targetRect.width / 2
      : window.innerWidth - 90;
    const endY = targetRect ? targetRect.top + targetRect.height / 2 : 34;

    const duration = 620;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-in-out cubic
      const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

      const x = task.startX + (endX - task.startX) * ease;
      // Tạo độ cong vồng lên trên khi bóng bay
      const arcHeight = Math.min(140, Math.abs(endX - task.startX) * 0.25 + 60);
      const y =
        task.startY +
        (endY - task.startY) * ease -
        Math.sin(Math.PI * ease) * arcHeight;

      const scale = 1.15 - 0.55 * ease;
      const opacity = t > 0.85 ? 1 - (t - 0.85) / 0.15 : 1;

      el.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
      el.style.opacity = String(Math.max(0, opacity));

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (targetEl) {
          targetEl.classList.remove('cart-btn--bump');
          void targetEl.offsetWidth;
          targetEl.classList.add('cart-btn--bump');
        }
        onComplete(task.id);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [task, onComplete]);

  return (
    <div
      ref={ballRef}
      className="fly-ball"
      aria-hidden="true"
      style={{
        transform: `translate3d(${task.startX}px, ${task.startY}px, 0)`,
      }}
    >
      +1
    </div>
  );
}
// #endregion

// #region FlyToCartLayer
export function FlyToCartLayer({ tasks, onComplete }: FlyToCartBallProps) {
  if (tasks.length === 0) return null;

  return (
    <>
      {tasks.map((task) => (
        <SingleFlyBall key={task.id} task={task} onComplete={onComplete} />
      ))}
    </>
  );
}
// #endregion