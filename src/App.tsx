import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import rawData from './data.json';
import { CelebrationOverlay } from './components/CelebrationOverlay';
import type { ConfettiPiece } from './components/CelebrationOverlay';
import { Home } from './components/Home';
import { LeafMarkIcon, MoonIcon, SunIcon } from './components/Icons';
import { Quiz } from './components/Quiz';
import { Result } from './components/Result';
import { SeedPhotoPicker } from './components/SeedPhotoPicker';
import { Study } from './components/Study';
import type {
  Category,
  ExamMode,
  QuestionCountOption,
  QuestionResult,
  QuizItem,
  SavedCropPhoto,
  WikimediaCandidate,
} from './types';
import { playApplause } from './utils/audio';
import {
  deleteUploadedPhoto,
  getAllUploadedPhotos,
  saveUploadedPhoto,
} from './utils/indexedDb';
import {
  flattenCategories,
  pickRandomPraise,
  shuffleArray,
  toBanglaNumber,
} from './utils/quizUtils';
import {
  loadSavedCropPhotos,
  removeCropPhotoChoice,
  saveCropPhotoChoice,
} from './utils/wikimedia';

const THEME_LS_KEY = 'id_exam_theme_v1';
const CONFETTI_EMOJIS = ['🌾', '🌿', '🎉', '👏', '🏆', '🌻', '✨', '🌱'];

type Screen = 'home' | 'quiz' | 'result' | 'study';

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_LS_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore localStorage error
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export default function App() {
  const categories = rawData as Category[];
  const allItems = useMemo(() => flattenCategories(categories), [categories]);

  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [hasManualTheme, setHasManualTheme] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_LS_KEY);
      return saved === 'light' || saved === 'dark';
    } catch {
      return false;
    }
  });

  const [screen, setScreen] = useState<Screen>('home');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [mode, setMode] = useState<ExamMode>('mcq');
  const [questionCount, setQuestionCount] = useState<QuestionCountOption>(10);

  const [quizItems, setQuizItems] = useState<QuizItem[]>([]);
  const [quizKey, setQuizKey] = useState(0);
  const [quizResults, setQuizResults] = useState<QuestionResult[]>([]);

  const [savedCropPhotos, setSavedCropPhotos] = useState<Record<string, SavedCropPhoto>>(() =>
    loadSavedCropPhotos()
  );
  const [uploadedPhotos, setUploadedPhotos] = useState<Record<string, string>>({});
  const [pickerItem, setPickerItem] = useState<QuizItem | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [confetti, setConfetti] = useState<ConfettiPiece[]>([]);
  const toastTimerRef = useRef<number | null>(null);
  const confettiTimerRef = useRef<number | null>(null);
  const confettiIdRef = useRef(0);

  // Sync data-theme attribute on <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Follow system theme changes unless user toggled manually
  useEffect(() => {
    if (hasManualTheme || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => {
      setTheme(e.matches ? 'dark' : 'light');
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, [hasManualTheme]);

  // Load manually uploaded photos from IndexedDB on startup
  useEffect(() => {
    let active = true;
    getAllUploadedPhotos().then((map) => {
      if (active) setUploadedPhotos(map);
    });
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    setHasManualTheme(true);
    try {
      localStorage.setItem(THEME_LS_KEY, next);
    } catch {
      // Ignore localStorage error
    }
  };

  const triggerCelebration = useCallback(
    (allCorrect: boolean, toastText: string) => {
      setToastMessage(toastText);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setToastMessage(null);
      }, 2200);

      playApplause(allCorrect);

      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) return;

      const count = allCorrect ? 28 : 8;
      const pieces: ConfettiPiece[] = Array.from({ length: count }, () => {
        confettiIdRef.current += 1;
        return {
          id: confettiIdRef.current,
          emoji: CONFETTI_EMOJIS[Math.floor(Math.random() * CONFETTI_EMOJIS.length)],
          left: 4 + Math.random() * 92,
          delay: Math.random() * 0.28,
          duration: 1.4 + Math.random() * 0.8,
          drift: (Math.random() - 0.5) * 110,
          rot: (Math.random() - 0.5) * 540,
        };
      });

      setConfetti(pieces);
      if (confettiTimerRef.current) window.clearTimeout(confettiTimerRef.current);
      confettiTimerRef.current = window.setTimeout(() => {
        setConfetti([]);
      }, 2400);
    },
    []
  );

  const handleQuizCelebrate = useCallback(
    (allCorrect: boolean, correctCount: number, totalCount: number) => {
      const praise = pickRandomPraise();
      const text = allCorrect
        ? `${praise} সবগুলো (${toBanglaNumber(totalCount)}/${toBanglaNumber(totalCount)}) সঠিক!`
        : `${praise} ${toBanglaNumber(correctCount)}/${toBanglaNumber(totalCount)}টি সঠিক`;
      triggerCelebration(allCorrect, text);
    },
    [triggerCelebration]
  );

  const handleResultCelebrate = useCallback(() => {
    triggerCelebration(true, 'অসাধারণ স্কোর! অভিনন্দন! 🏆');
  }, [triggerCelebration]);

  const startNewQuiz = useCallback(
    (customItems?: QuizItem[]) => {
      const pool = customItems
        ? customItems
        : selectedCategoryId === 'all'
        ? allItems
        : allItems.filter((item) => item.categoryId === selectedCategoryId);

      const shuffled = shuffleArray(pool);
      const sliced =
        customItems || questionCount === 'all'
          ? shuffled
          : shuffled.slice(0, Math.min(questionCount, shuffled.length));

      setQuizItems(sliced);
      setQuizResults([]);
      setQuizKey((k) => k + 1);
      setScreen('quiz');
      window.scrollTo({ top: 0 });
    },
    [allItems, selectedCategoryId, questionCount]
  );

  const handleStartFromHome = () => {
    if (mode === 'study') {
      setScreen('study');
      window.scrollTo({ top: 0 });
    } else {
      startNewQuiz();
    }
  };

  const handleSelectRemotePhoto = async (itemId: string, candidate: WikimediaCandidate) => {
    await deleteUploadedPhoto(itemId);
    setUploadedPhotos((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });

    const updated = saveCropPhotoChoice(itemId, {
      url: candidate.url,
      source: candidate.source,
      artist: candidate.artist,
      license: candidate.license,
      updatedAt: Date.now(),
    });
    setSavedCropPhotos(updated);
  };

  const handleUploadLocalPhoto = async (itemId: string, dataUrl: string) => {
    await saveUploadedPhoto(itemId, dataUrl);
    setUploadedPhotos((prev) => ({ ...prev, [itemId]: dataUrl }));
    const updated = removeCropPhotoChoice(itemId);
    setSavedCropPhotos(updated);
  };

  const handleResetPhoto = async (itemId: string) => {
    await deleteUploadedPhoto(itemId);
    setUploadedPhotos((prev) => {
      const copy = { ...prev };
      delete copy[itemId];
      return copy;
    });
    const updated = removeCropPhotoChoice(itemId);
    setSavedCropPhotos(updated);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header-inner">
          <button
            type="button"
            className="brand-group"
            onClick={() => setScreen('home')}
            style={{ textAlign: 'left' }}
            aria-label="হোম পেজে যান"
          >
            <span className="brand-tile" aria-hidden="true">
              <LeafMarkIcon />
            </span>
            <h1 className="brand-title">আইডেন্টিফিকেশন এক্সাম</h1>
          </button>

          <button
            type="button"
            className="icon-btn"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'লাইট থিম চালু করুন' : 'ডার্ক থিম চালু করুন'
            }
            title={theme === 'dark' ? 'লাইট থিম' : 'ডার্ক থিম'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>

      {screen === 'home' && (
        <Home
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          mode={mode}
          questionCount={questionCount}
          onSelectCategory={setSelectedCategoryId}
          onSelectMode={setMode}
          onSelectCount={setQuestionCount}
          onStart={handleStartFromHome}
        />
      )}

      {screen === 'quiz' && mode !== 'study' && (
        <Quiz
          key={quizKey}
          items={quizItems}
          allCategories={categories}
          mode={mode}
          savedCropPhotos={savedCropPhotos}
          uploadedPhotos={uploadedPhotos}
          onOpenPhotoPicker={setPickerItem}
          onCelebrate={handleQuizCelebrate}
          onFinish={(res) => {
            setQuizResults(res);
            setScreen('result');
            window.scrollTo({ top: 0 });
          }}
          onExit={() => {
            setScreen('home');
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      {screen === 'result' && (
        <Result
          results={quizResults}
          savedCropPhotos={savedCropPhotos}
          uploadedPhotos={uploadedPhotos}
          onOpenPhotoPicker={setPickerItem}
          onRetryWrong={(wrong) => startNewQuiz(wrong)}
          onNewSet={() => startNewQuiz()}
          onHome={() => {
            setScreen('home');
            window.scrollTo({ top: 0 });
          }}
          onCelebrateHighScore={handleResultCelebrate}
        />
      )}

      {screen === 'study' && (
        <Study
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          savedCropPhotos={savedCropPhotos}
          uploadedPhotos={uploadedPhotos}
          onOpenPhotoPicker={setPickerItem}
          onBack={() => {
            setScreen('home');
            window.scrollTo({ top: 0 });
          }}
        />
      )}

      <SeedPhotoPicker
        item={pickerItem}
        currentPhoto={pickerItem ? savedCropPhotos[pickerItem.id] : undefined}
        hasUploadedPhoto={Boolean(pickerItem && uploadedPhotos[pickerItem.id])}
        onClose={() => setPickerItem(null)}
        onSelectRemote={handleSelectRemotePhoto}
        onUploadLocal={handleUploadLocalPhoto}
        onResetPhoto={handleResetPhoto}
      />

      <CelebrationOverlay toastMessage={toastMessage} confetti={confetti} />
    </div>
  );
}
