import { useEffect, useRef } from 'react';
import type { QuestionResult, QuizItem, SavedCropPhoto } from '../types';
import { toBanglaNumber } from '../utils/quizUtils';
import { SpecimenPlate } from './SpecimenPlate';

interface ResultProps {
  results: QuestionResult[];
  savedCropPhotos: Record<string, SavedCropPhoto>;
  uploadedPhotos: Record<string, string>;
  onOpenPhotoPicker: (item: QuizItem) => void;
  onRetryWrong: (wrongItems: QuizItem[]) => void;
  onNewSet: () => void;
  onHome: () => void;
  onCelebrateHighScore: () => void;
}

export function Result({
  results,
  savedCropPhotos,
  uploadedPhotos,
  onOpenPhotoPicker,
  onRetryWrong,
  onNewSet,
  onHome,
  onCelebrateHighScore,
}: ResultProps) {
  const totalFields = results.reduce((sum, r) => sum + r.fields.length, 0);
  const correctFields = results.reduce((sum, r) => sum + r.correctCount, 0);
  const wrongFields = totalFields - correctFields;
  const percent = totalFields > 0 ? Math.round((correctFields / totalFields) * 100) : 0;

  const wrongItems = results.filter((r) => !r.allCorrect);
  const celebratedRef = useRef(false);

  useEffect(() => {
    if (percent >= 80 && !celebratedRef.current) {
      celebratedRef.current = true;
      onCelebrateHighScore();
    }
  }, [percent, onCelebrateHighScore]);

  // Per-category breakdown
  const categoryStats = new Map<
    string,
    { title: string; icon: string; correct: number; total: number }
  >();

  for (const r of results) {
    const existing = categoryStats.get(r.item.categoryId) || {
      title: r.item.categoryTitle,
      icon: r.item.categoryIcon,
      correct: 0,
      total: 0,
    };
    existing.correct += r.correctCount;
    existing.total += r.fields.length;
    categoryStats.set(r.item.categoryId, existing);
  }

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (percent / 100) * circumference;

  return (
    <main className="main-container no-sticky-bottom">
      <div className="card result-hero">
        <div className="score-ring-wrap">
          <svg
            className="score-ring-svg"
            width="136"
            height="136"
            viewBox="0 0 136 136"
            aria-hidden="true"
          >
            <circle className="score-ring-bg" cx="68" cy="68" r={radius} />
            <circle
              className={`score-ring-fg${percent >= 80 ? ' high' : ''}`}
              cx="68"
              cy="68"
              r={radius}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
          <div className="score-ring-center">
            <span className="score-percent tabular-nums">
              {toBanglaNumber(percent)}%
            </span>
            <span className="score-sub">স্কোর</span>
          </div>
        </div>

        <div>
          <h2 style={{ margin: '0 0 4px', fontSize: '21px' }}>
            {percent >= 80
              ? 'দারুণ ফলাফল! অসাধারণ প্রস্তুতি 🏆'
              : percent >= 50
              ? 'ভালো চেষ্টা! আরেকটু অনুশীলন করুন 👏'
              : 'আরও অনুশীলন প্রয়োজন, চালিয়ে যান 💪'}
          </h2>
          <p style={{ margin: 0, fontSize: '14px', color: 'var(--text-muted)' }}>
            মোট {toBanglaNumber(results.length)}টি নমুনার ({toBanglaNumber(totalFields)}টি ফিল্ড) মূল্যায়ন
          </p>
        </div>

        <div className="result-stats-row tabular-nums">
          <span className="stat-correct">✓ সঠিক: {toBanglaNumber(correctFields)}</span>
          <span className="stat-wrong">✕ ভুল: {toBanglaNumber(wrongFields)}</span>
        </div>
      </div>

      <div className="card breakdown-card">
        <h3>ক্যাটাগরি ভিত্তিক ফলাফল</h3>
        {[...categoryStats.entries()].map(([catId, stat]) => {
          const pct = stat.total > 0 ? Math.round((stat.correct / stat.total) * 100) : 0;
          return (
            <div key={catId} className="breakdown-row">
              <div className="breakdown-top">
                <span>
                  {stat.icon} {stat.title}
                </span>
                <span className="tabular-nums" style={{ fontWeight: 600 }}>
                  {toBanglaNumber(stat.correct)}/{toBanglaNumber(stat.total)} ({toBanglaNumber(pct)}%)
                </span>
              </div>
              <div className="breakdown-bar-track">
                <div className="breakdown-bar-fill" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <div className="result-actions" style={{ marginBottom: '22px' }}>
        {wrongItems.length > 0 && (
          <button
            type="button"
            className="btn btn-gold"
            onClick={() => onRetryWrong(wrongItems.map((w) => w.item))}
          >
            ভুলগুলো আবার প্র্যাকটিস ({toBanglaNumber(wrongItems.length)}টি)
          </button>
        )}
        <div className="result-actions-pair">
          <button type="button" className="btn btn-primary" onClick={onNewSet}>
            নতুন সেট
          </button>
          <button type="button" className="btn btn-secondary" onClick={onHome}>
            হোম
          </button>
        </div>
      </div>

      {wrongItems.length > 0 && (
        <section className="wrong-section">
          <h3>ভুল হওয়া নমুনাগুলো ({toBanglaNumber(wrongItems.length)}টি)</h3>
          <div className="wrong-list">
            {wrongItems.map((res) => (
              <div key={res.item.id} className="card wrong-item-card">
                <SpecimenPlate
                  item={res.item}
                  savedPhoto={savedCropPhotos[res.item.id]}
                  uploadedDataUrl={uploadedPhotos[res.item.id]}
                  compact={true}
                  allowPhotoPicker={true}
                  onOpenPhotoPicker={onOpenPhotoPicker}
                />

                <div>
                  {res.fields.map((f) => (
                    <div key={f.key} className="field-summary-row">
                      <div className="field-summary-label">{f.label}</div>
                      <div
                        className={`field-summary-val${f.isScientific ? ' sci-name' : ''}`}
                      >
                        {f.expected}
                      </div>
                      {!f.isCorrect && (
                        <div className="field-summary-user">
                          আপনার উত্তর: {f.userAnswer || '(খালি)'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
