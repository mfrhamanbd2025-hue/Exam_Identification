import { useEffect, useState } from 'react';
import type { QuizItem, SavedCropPhoto } from '../types';
import { SearchPhotoIcon } from './Icons';

interface SpecimenPlateProps {
  item: QuizItem;
  savedPhoto?: SavedCropPhoto;
  uploadedDataUrl?: string;
  hideHint?: boolean;
  allowPhotoPicker?: boolean;
  onOpenPhotoPicker?: (item: QuizItem) => void;
  compact?: boolean;
}

export function SpecimenPlate({
  item,
  savedPhoto,
  uploadedDataUrl,
  hideHint = false,
  allowPhotoPicker = false,
  onOpenPhotoPicker,
  compact = false,
}: SpecimenPlateProps) {
  const resolvedSrc = item.img || uploadedDataUrl || savedPhoto?.url || '';
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedSrc]);

  const isCrop = item.categoryId === 'crop';
  const showImage = Boolean(resolvedSrc) && !imgFailed;

  const creditParts: string[] = [];
  if (savedPhoto && !item.img && !uploadedDataUrl) {
    creditParts.push(
      savedPhoto.source === 'wikipedia'
        ? 'Photo: Wikipedia'
        : 'Photo: Wikimedia Commons'
    );
    if (savedPhoto.artist) creditParts.push(savedPhoto.artist);
    if (savedPhoto.license) creditParts.push(savedPhoto.license);
  }

  return (
    <div className="card specimen-plate">
      <div className="specimen-cat-line">
        <span>
          {item.categoryIcon} {item.categoryTitle}
        </span>
        {!hideHint && item.hint ? (
          <span className="plate-hint-text">{item.hint}</span>
        ) : null}
      </div>

      <div
        className="plate-image-frame"
        style={compact ? { height: '190px' } : undefined}
      >
        {showImage ? (
          <img
            src={resolvedSrc}
            alt={hideHint ? 'নমুনা ছবি' : item.v.e || item.v.n || item.v.c || 'নমুনা ছবি'}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : (
          <div className="plate-placeholder">
            <span className="plate-emoji" aria-hidden="true">
              {item.emoji || item.categoryIcon}
            </span>
            <span className="plate-hint-text">
              {isCrop
                ? 'এই শস্যের বীজের ছবি এখনো যোগ করা হয়নি'
                : 'ছবি লোড করা যায়নি'}
            </span>
          </div>
        )}
      </div>

      {(creditParts.length > 0 || (isCrop && allowPhotoPicker && onOpenPhotoPicker)) && (
        <div className="plate-actions-row">
          <div className="photo-credit">
            {creditParts.length > 0 ? creditParts.join(' · ') : null}
          </div>
          {isCrop && allowPhotoPicker && onOpenPhotoPicker && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onOpenPhotoPicker(item)}
            >
              <SearchPhotoIcon />
              <span>{showImage ? 'ছবি পরিবর্তন করুন' : 'বীজের ছবি খুঁজুন'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
