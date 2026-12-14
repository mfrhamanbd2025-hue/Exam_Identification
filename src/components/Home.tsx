import type { Category, ExamMode, QuestionCountOption } from '../types';
import { toBanglaNumber } from '../utils/quizUtils';

interface HomeProps {
  categories: Category[];
  selectedCategoryId: string;
  mode: ExamMode;
  questionCount: QuestionCountOption;
  onSelectCategory: (id: string) => void;
  onSelectMode: (mode: ExamMode) => void;
  onSelectCount: (count: QuestionCountOption) => void;
  onStart: () => void;
}

const MODE_OPTIONS: Array<{ id: ExamMode; label: string }> = [
  { id: 'mcq', label: 'MCQ' },
  { id: 'write', label: 'Write' },
  { id: 'study', label: 'Study' },
];

const COUNT_OPTIONS: Array<{ value: QuestionCountOption; label: string }> = [
  { value: 5, label: '৫' },
  { value: 10, label: '১০' },
  { value: 20, label: '২০' },
  { value: 'all', label: 'সবগুলো' },
];

export function Home({
  categories,
  selectedCategoryId,
  mode,
  questionCount,
  onSelectCategory,
  onSelectMode,
  onSelectCount,
  onStart,
}: HomeProps) {
  const totalItems = categories.reduce((sum, c) => sum + c.items.length, 0);
  const selectedCategory = categories.find((c) => c.id === selectedCategoryId);
  const availableCount = selectedCategory ? selectedCategory.items.length : totalItems;

  const effectiveCount =
    questionCount === 'all' ? availableCount : Math.min(questionCount, availableCount);

  return (
    <>
      <main className="main-container">
        <div className="hero-intro">
          <h2>ল্যাব আইডেন্টিফিকেশন প্র্যাকটিস</h2>
          <p>শস্য, আগাছা, যন্ত্রপাতি ও সার শনাক্তকরণের ব্যবহারিক পরীক্ষার প্রস্তুতি</p>
        </div>

        <section className="section-block" aria-labelledby="cat-heading">
          <span id="cat-heading" className="section-label">
            ১. ক্যাটাগরি বেছে নিন
          </span>

          <div className="card category-list" role="radiogroup" aria-labelledby="cat-heading">
            <button
              type="button"
              role="radio"
              aria-checked={selectedCategoryId === 'all'}
              className={`category-row${selectedCategoryId === 'all' ? ' selected' : ''}`}
              onClick={() => onSelectCategory('all')}
            >
              <span className="cat-icon-box" aria-hidden="true">
                📚
              </span>
              <span className="cat-body">
                <span className="cat-title" style={{ display: 'block' }}>
                  সবগুলো ক্যাটাগরি
                </span>
                <span className="cat-meta" style={{ display: 'block' }}>
                  শস্য · আগাছা · ইকুইপমেন্ট · কেমিক্যাল ও জৈব সার
                </span>
              </span>
              <span className="cat-count tabular-nums">{toBanglaNumber(totalItems)}টি</span>
              <span className="radio-dot" aria-hidden="true">
                {selectedCategoryId === 'all' && <span className="radio-dot-inner" />}
              </span>
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategoryId === cat.id;
              const fieldSummary = cat.fields.map((f) => f.l).join(' · ');
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  className={`category-row${isSelected ? ' selected' : ''}`}
                  onClick={() => onSelectCategory(cat.id)}
                >
                  <span className="cat-icon-box" aria-hidden="true">
                    {cat.icon}
                  </span>
                  <span className="cat-body">
                    <span className="cat-title" style={{ display: 'block' }}>
                      {cat.title}
                    </span>
                    <span className="cat-meta" style={{ display: 'block' }}>
                      {fieldSummary}
                    </span>
                  </span>
                  <span className="cat-count tabular-nums">
                    {toBanglaNumber(cat.items.length)}টি
                  </span>
                  <span className="radio-dot" aria-hidden="true">
                    {isSelected && <span className="radio-dot-inner" />}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <section className="section-block" aria-labelledby="mode-heading">
          <span id="mode-heading" className="section-label">
            ২. অনুশীলনের ধরন
          </span>

          <div className="segmented-control" role="tablist" aria-labelledby="mode-heading">
            {MODE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={mode === opt.id}
                className={`seg-btn${mode === opt.id ? ' active' : ''}`}
                onClick={() => onSelectMode(opt.id)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </section>

        {mode !== 'study' && (
          <section className="section-block" aria-labelledby="count-heading">
            <span id="count-heading" className="section-label">
              ৩. প্রশ্ন সংখ্যা (মোট {toBanglaNumber(availableCount)}টি থেকে{' '}
              {toBanglaNumber(effectiveCount)}টি)
            </span>

            <div className="count-grid" role="radiogroup" aria-labelledby="count-heading">
              {COUNT_OPTIONS.map((opt) => (
                <button
                  key={String(opt.value)}
                  type="button"
                  role="radio"
                  aria-checked={questionCount === opt.value}
                  className={`count-btn tabular-nums${questionCount === opt.value ? ' active' : ''}`}
                  onClick={() => onSelectCount(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>
        )}
      </main>

      <div className="sticky-bottom-bar">
        <div className="sticky-bottom-inner">
          <button type="button" className="btn btn-primary" onClick={onStart}>
            {mode === 'study' ? 'স্টাডি শুরু করুন' : 'পরীক্ষা শুরু করুন'}
          </button>
        </div>
      </div>
    </>
  );
}
