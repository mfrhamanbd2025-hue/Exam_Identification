import type { CSSProperties } from 'react';

export interface ConfettiPiece {
  id: number;
  emoji: string;
  left: number;
  delay: number;
  duration: number;
  drift: number;
  rot: number;
}

interface CelebrationOverlayProps {
  toastMessage: string | null;
  confetti: ConfettiPiece[];
}

export function CelebrationOverlay({ toastMessage, confetti }: CelebrationOverlayProps) {
  return (
    <>
      {toastMessage && (
        <div className="toast-banner" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}

      {confetti.length > 0 && (
        <div className="confetti-layer" aria-hidden="true">
          {confetti.map((piece) => {
            const style: CSSProperties & Record<string, string> = {
              left: `${piece.left}%`,
              animationDelay: `${piece.delay}s`,
              '--dur': `${piece.duration}s`,
              '--drift': `${piece.drift}px`,
              '--rot': `${piece.rot}deg`,
            };
            return (
              <span key={piece.id} className="confetti-piece" style={style}>
                {piece.emoji}
              </span>
            );
          })}
        </div>
      )}
    </>
  );
}
