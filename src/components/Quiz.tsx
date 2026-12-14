import { useEffect, useMemo, useState } from 'react';
import type { KeyboardEvent } from 'react';
import type {
  Category,
  ExamMode,
  FieldResult,
  QuestionResult,
  QuizItem,
  SavedCropPhoto,
} from '../types';
import {
  buildMcqOptions,
  gradeLongAnswer,
  gradeShortAnswer,
  isScientificField,
  pickRandomPraise,
  toBanglaNumber,
} from '../utils/quizUtils';
import { CheckIcon, CloseIcon, CrossIcon } from './Icons';
import { SpecimenPlate } from './SpecimenPlate';

interface QuizProps {
  items: QuizItem[];
  allCategories: Category[];
  mode: Exclude<ExamMode, 'study'>;
  savedCropPhotos: Record<string, SavedCropPhoto>;
  uploadedPhotos: Record<string, string>;
  onOpenPhotoPicker: (item: QuizItem) => void;
  onCelebrate: (allCorrect: boolean, correctCount: number, totalCount: number) => void;
  onFinish: (results: QuestionResult[]) => void;
  onExit: () => void;
}

export function Quiz({
  items,
  allCategories,
  mode,
  savedCropPhotos,
  uploadedPhotos,
  onOpenPhotoPicker,
  onCelebrate,
  onFinish,
  onExit,
}: QuizProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submittedFields, setSubmittedFields] = useState<FieldResult[] | null>(null);
  const [results, setResults] = useState<QuestionResult[]>([]);
  const [confirmExit, setConfirmExit] = useState(false);

  const currentItem = items[currentIndex];

  // Reset per-question draft inputs when moving to next question
  useEffect(() => {
    setAnswers({});
    setSubmittedFields(null);
  }, [currentIndex, items]);

  // Precompute shuffled MCQ options for the current item so they remain stable during interactions
  const mcqOptionsMap = useMemo(() => {
    const map: Record<string, string[]> = {};
    if (mode === 'mcq' && currentItem) {
      for (const field of currentItem.fields) {
        map[field.k] = buildMcqOptions(currentItem, field, allCategories);
      }
    }
    return map;
  }, [mode, currentItem, allCategories]);

  if (!currentItem) return null;

  const isSubmitted = submittedFields !== null;
  const isLastQuestion = currentIndex === items.length - 1;

  const allMcqSelected =
    mode === 'mcq'
      ? currentItem.fields.every((f) => Boolean(answers[f.k]))
      : true;

  const handleFieldChange = (fieldKey: string, val: string) => {
    if (isSubmitted) return;
    setAnswers((prev) => ({ ...prev, [fieldKey]: val }));
  };

  const handleSubmit = () => {
    if (isSubmitted) return;
    if (mode === 'mcq' && !allMcqSelected) return;

    const evaluated: FieldResult[] = currentItem.fields.map((field) => {
      const expected = currentItem.v[field.k] || '';
      const userAnswer = answers[field.k] || '';
      const isLong = Boolean(field.long);
      const isScientific = isScientificField(currentItem.categoryId, field.k);

      let isCorrect = false;
      if (mode === 'mcq') {
        isCorrect = userAnswer === expected;
      } else if (isLong) {
        isCorrect = gradeLongAnswer(userAnswer, expected);
      } else {
        isCorrect = gradeShortAnswer(userAnswer, expected, currentItem.alt?.[field.k]);
      }

      return {
        key: field.k,
        label: field.l,
        expected,
        userAnswer,
        isCorrect,
        praise: isCorrect ? pickRandomPraise() : undefined,
        isLong,
        isScientific,
      };
    });

    const correctCount = evaluated.filter((f) => f.isCorrect).length;
    const allCorrect = correctCount === evaluated.length;

    setSubmittedFields(evaluated);

    if (correctCount > 0) {
      onCelebrate(allCorrect, correctCount, evaluated.length);
    }
  };

  const handleFlipLongField = (fieldKey: string) => {
    if (!submittedFields) return;
    setSubmittedFields((prev) =>
      prev
        ? prev.map((f) => {
            if (f.key !== fieldKey) return f;
            const flipped = !f.isCorrect;
            return {
              ...f,
              isCorrect: flipped,
              praise: flipped ? f.praise || pickRandomPraise() : undefined,
            };
          })
        : null
    );
  };

  const handleNext = () => {
    if (!submittedFields) return;
    const correctCount = submittedFields.filter((f) => f.isCorrect).length;
    const questionResult: QuestionResult = {
      item: currentItem,
      fields: submittedFields,
      allCorrect: correctCount === submittedFields.length,
      correctCount,
    };

    const nextResults = [...results, questionResult];
    if (isLastQuestion) {
      onFinish(nextResults);
    } else {
      setResults(nextResults);
      setCurrentIndex((i) => i + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleInputKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isSubmitted) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <>
      <main className="main-container">
        <div className="quiz-topbar">
          <button
            type="button"
            className="icon-btn"
            aria-label="পরীক্ষা বন্ধ করুন"
            onClick={() => {
              if (results.length === 0 && !isSubmitted) {
                onExit();
              } else {
                setConfirmExit((v) => !v);
              }
            }}
          >
            <CloseIcon />
          </button>

          <div className="progress-ticks" aria-label="অগ্রগতি">
            {items.map((item, idx) => {
              let cls = 'progress-tick';
              if (idx < results.length) {
                cls += results[idx].allCorrect ? ' correct' : ' wrong';
              } else if (idx === currentIndex) {
                if (submittedFields) {
                  const allOk = submittedFields.every((f) => f.isCorrect);
                  cls += allOk ? ' correct' : ' wrong';
                } else {
                  cls += ' current';
                }
              }
              return <span key={item.id} className={cls} />;
            })}
          </div>

          <div className="quiz-counter tabular-nums">
            {toBanglaNumber(currentIndex + 1)} / {toBanglaNumber(items.length)}
          </div>
        </div>

        {confirmExit && (
          <div className="card confirm-bar" role="alert">
            <span style={{ fontSize: '14px', fontWeight: 600 }}>
              পরীক্ষা থেকে বেরিয়ে হোমে যাবেন?
            </span>
            <div className="confirm-bar-actions">
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setConfirmExit(false)}
              >
                না, থাকুন
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={onExit}
              >
                হ্যাঁ, বের হন
              </button>
            </div>
          </div>
        )}

        <SpecimenPlate
          item={currentItem}
          savedPhoto={savedCropPhotos[currentItem.id]}
          uploadedDataUrl={uploadedPhotos[currentItem.id]}
          hideHint={!isSubmitted}
          allowPhotoPicker={true}
          onOpenPhotoPicker={onOpenPhotoPicker}
        />

        <div className="fields-stack">
          {currentItem.fields.map((field) => {
            const evalField = submittedFields?.find((f) => f.key === field.k);
            const isSci = isScientificField(currentItem.categoryId, field.k);
            const isLong = Boolean(field.long);
            const options = mcqOptionsMap[field.k] || [];

            return (
              <div key={field.k} className="card field-card">
                <div className="field-header">
                  <span className="field-title">{field.l}</span>
                  {evalField && (
                    <span
                      className={`field-status-label ${
                        evalField.isCorrect ? 'correct' : 'wrong'
                      }`}
                    >
                      {evalField.isCorrect ? <CheckIcon /> : <CrossIcon />}
                      <span>{evalField.isCorrect ? 'সঠিক' : 'ভুল'}</span>
                    </span>
                  )}
                </div>

                {mode === 'mcq' ? (
                  <div className="mcq-options">
                    {options.map((option) => {
                      const selected = answers[field.k] === option;
                      let optClass = 'mcq-opt';
                      if (isSubmitted) {
                        if (option === currentItem.v[field.k]) {
                          optClass += ' correct';
                        } else if (selected) {
                          optClass += ' wrong';
                        }
                      } else if (selected) {
                        optClass += ' selected';
                      }

                      return (
                        <button
                          key={option}
                          type="button"
                          disabled={isSubmitted}
                          className={optClass}
                          onClick={() => handleFieldChange(field.k, option)}
                        >
                          <span className={isSci ? 'sci-name' : undefined}>
                            {option}
                          </span>
                          {isSubmitted && option === currentItem.v[field.k] && (
                            <span style={{ color: 'var(--correct)', flexShrink: 0 }}>
                              <CheckIcon />
                            </span>
                          )}
                          {isSubmitted &&
                            selected &&
                            option !== currentItem.v[field.k] && (
                              <span style={{ color: 'var(--wrong)', flexShrink: 0 }}>
                                <CrossIcon />
                              </span>
                            )}
                        </button>
                      );
                    })}
                  </div>
                ) : isLong ? (
                  <textarea
                    className={`text-area${
                      evalField ? (evalField.isCorrect ? ' correct' : ' wrong') : ''
                    }`}
                    value={answers[field.k] || ''}
                    disabled={isSubmitted}
                    placeholder={`${field.l} লিখুন...`}
                    onChange={(e) => handleFieldChange(field.k, e.target.value)}
                  />
                ) : (
                  <input
                    type="text"
                    className={`text-input${isSci ? ' sci-name' : ''}${
                      evalField ? (evalField.isCorrect ? ' correct' : ' wrong') : ''
                    }`}
                    value={answers[field.k] || ''}
                    disabled={isSubmitted}
                    placeholder={`${field.l} লিখুন...`}
                    autoComplete="off"
                    autoCapitalize="none"
                    onKeyDown={handleInputKeyDown}
                    onChange={(e) => handleFieldChange(field.k, e.target.value)}
                  />
                )}

                {evalField && (
                  <div className="field-feedback">
                    {evalField.isCorrect && evalField.praise && (
                      <div className="praise-text">{evalField.praise}</div>
                    )}

                    {(mode === 'write' || !evalField.isCorrect) && (
                      <div className="answer-reveal">
                        <span className="answer-reveal-label">সঠিক উত্তর:</span>
                        <strong className={isSci ? 'sci-name' : undefined}>
                          {evalField.expected}
                        </strong>
                      </div>
                    )}

                    {mode === 'write' && evalField.isLong && (
                      <button
                        type="button"
                        className="flip-btn"
                        onClick={() => handleFlipLongField(field.k)}
                      >
                        {evalField.isCorrect
                          ? 'ভুল হিসেবে চিহ্নিত করুন'
                          : 'সঠিক হিসেবে ধরুন'}
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>

      <div className="sticky-bottom-bar">
        <div className="sticky-bottom-inner">
          {!isSubmitted ? (
            <button
              type="button"
              className="btn btn-primary"
              disabled={mode === 'mcq' && !allMcqSelected}
              onClick={handleSubmit}
            >
              {mode === 'mcq' && !allMcqSelected
                ? 'সব ফিল্ডের উত্তর বাছাই করুন'
                : 'উত্তর জমা দিন'}
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={handleNext}>
              {isLastQuestion ? 'ফলাফল দেখুন' : 'পরবর্তী প্রশ্ন'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
