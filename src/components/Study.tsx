import { useMemo, useState } from 'react';
import type { Category, QuizItem, SavedCropPhoto } from '../types';
import { isScientificField, toBanglaNumber } from '../utils/quizUtils';
import { BackIcon } from './Icons';
import { SpecimenPlate } from './SpecimenPlate';

interface StudyProps {
  categories: Category[];
  selectedCategoryId: string;
  savedCropPhotos: Record<string, SavedCropPhoto>;
  uploadedPhotos: Record<string, string>;
  onOpenPhotoPicker: (item: QuizItem) => void;
  onBack: () => void;
}

export function Study({
  categories,
  selectedCategoryId,
  savedCropPhotos,
  uploadedPhotos,
  onOpenPhotoPicker,
  onBack,
}: StudyProps) {
  const [query, setQuery] = useState('');

  const visibleCategories = useMemo(() => {
    const filteredCats =
      selectedCategoryId === 'all'
        ? categories
        : categories.filter((c) => c.id === selectedCategoryId);

    const q = query.trim().toLowerCase();

    return filteredCats
      .map((cat) => {
        const items: QuizItem[] = cat.items
          .map((item, idx) => ({
            id: `${cat.id}-${idx}`,
            categoryId: cat.id,
            categoryTitle: cat.title,
            categoryIcon: cat.icon,
            fields: cat.fields,
            v: item.v,
            img: item.img,
            alt: item.alt,
            emoji: item.emoji,
            hint: item.hint,
          }))
          .filter((item) => {
            if (!q) return true;
            const hay = [
              ...Object.values(item.v),
              item.hint || '',
              ...(item.alt ? Object.values(item.alt).flat() : []),
            ]
              .join(' ')
              .toLowerCase();
            return hay.includes(q);
          });

        return { cat, items };
      })
      .filter((group) => group.items.length > 0);
  }, [categories, selectedCategoryId, query]);

  const totalShown = visibleCategories.reduce((s, g) => s + g.items.length, 0);
  const titleText =
    selectedCategoryId === 'all'
      ? 'সবগুলো ক্যাটাগরি — স্টাডি'
      : `${categories.find((c) => c.id === selectedCategoryId)?.title || ''} — স্টাডি`;

  return (
    <main className="main-container no-sticky-bottom">
      <div className="study-toolbar">
        <button
          type="button"
          className="icon-btn"
          aria-label="হোমে ফিরে যান"
          onClick={onBack}
        >
          <BackIcon />
        </button>

        <div className="study-title-wrap">
          <h2>{titleText}</h2>
          <span className="tabular-nums">মোট {toBanglaNumber(totalShown)}টি নমুনা</span>
        </div>
      </div>

      <div className="study-search">
        <input
          type="search"
          className="text-input"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="নাম, বৈজ্ঞানিক নাম বা পরিবার লিখে খুঁজুন..."
          aria-label="নমুনা খুঁজুন"
        />
      </div>

      {visibleCategories.length === 0 ? (
        <div className="card" style={{ padding: '24px', textAlign: 'center' }}>
          <p style={{ margin: 0, color: 'var(--text-muted)' }}>
            &ldquo;{query}&rdquo; এর জন্য কোনো নমুনা পাওয়া যায়নি।
          </p>
        </div>
      ) : (
        visibleCategories.map(({ cat, items }) => (
          <section key={cat.id}>
            <h3 className="study-cat-heading">
              <span aria-hidden="true">{cat.icon}</span>
              <span>{cat.title}</span>
              <span className="tabular-nums" style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                ({toBanglaNumber(items.length)})
              </span>
            </h3>

            <div className="study-items-list">
              {items.map((item) => (
                <article key={item.id} className="card study-card">
                  <div className="study-plate-wrap">
                    <SpecimenPlate
                      item={item}
                      savedPhoto={savedCropPhotos[item.id]}
                      uploadedDataUrl={uploadedPhotos[item.id]}
                      compact={true}
                      allowPhotoPicker={true}
                      onOpenPhotoPicker={onOpenPhotoPicker}
                    />
                  </div>

                  <div>
                    {item.fields.map((field) => {
                      const isSci = isScientificField(item.categoryId, field.k);
                      return (
                        <div key={field.k} className="field-summary-row">
                          <div className="field-summary-label">{field.l}</div>
                          <div className={`field-summary-val${isSci ? ' sci-name' : ''}`}>
                            {item.v[field.k]}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))
      )}
    </main>
  );
}
