import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import type { QuizItem, SavedCropPhoto, WikimediaCandidate } from '../types';
import { resizeImageToMax500 } from '../utils/indexedDb';
import { findSeedPhotos } from '../utils/wikimedia';
import { CloseIcon, UploadIcon } from './Icons';

interface SeedPhotoPickerProps {
  item: QuizItem | null;
  currentPhoto?: SavedCropPhoto;
  hasUploadedPhoto: boolean;
  onClose: () => void;
  onSelectRemote: (itemId: string, candidate: WikimediaCandidate) => void;
  onUploadLocal: (itemId: string, dataUrl: string) => Promise<void>;
  onResetPhoto: (itemId: string) => Promise<void>;
}

export function SeedPhotoPicker({
  item,
  currentPhoto,
  hasUploadedPhoto,
  onClose,
  onSelectRemote,
  onUploadLocal,
  onResetPhoto,
}: SeedPhotoPickerProps) {
  const [candidates, setCandidates] = useState<WikimediaCandidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadCandidates = useCallback(async () => {
    if (!item) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const list = await findSeedPhotos(item.id, item.v.e || '', item.v.s || '');
      setCandidates(list);
      if (list.length === 0) {
        setErrorMsg('উইকিমিডিয়ায় এই বীজের কোনো উপযুক্ত ছবি পাওয়া যায়নি। নিচ থেকে নিজে ছবি আপলোড করতে পারেন।');
      }
    } catch {
      setErrorMsg('ইন্টারনেট সংযোগে সমস্যা হচ্ছে বা ছবি খোঁজা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।');
    } finally {
      setLoading(false);
    }
  }, [item]);

  useEffect(() => {
    if (item) {
      loadCandidates();
    } else {
      setCandidates([]);
      setErrorMsg(null);
    }
  }, [item, loadCandidates]);

  if (!item) return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const resized = await resizeImageToMax500(file);
      await onUploadLocal(item.id, resized);
      onClose();
    } catch {
      setErrorMsg('ছবিটি প্রসেস করা যায়নি। অন্য একটি ছবি দিয়ে চেষ্টা করুন।');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="seed-picker-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="modal-header">
          <h3 id="seed-picker-title">
            {item.emoji} {item.v.e || item.v.c} — বীজের ছবি নির্বাচন
          </h3>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            aria-label="বন্ধ করুন"
          >
            <CloseIcon />
          </button>
        </div>

        <div className="modal-body">
          {loading ? (
            <div className="picker-grid" aria-label="ছবি খোঁজা হচ্ছে">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="skeleton-box" />
              ))}
            </div>
          ) : errorMsg ? (
            <div className="error-box">
              <p style={{ margin: 0, fontSize: '14px' }}>{errorMsg}</p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={loadCandidates}
              >
                আবার চেষ্টা করুন
              </button>
            </div>
          ) : (
            <div className="picker-grid">
              {candidates.map((cand) => {
                const isSelected = currentPhoto?.url === cand.url;
                return (
                  <button
                    key={cand.url}
                    type="button"
                    className={`picker-thumb-btn${isSelected ? ' active' : ''}`}
                    onClick={() => {
                      onSelectRemote(item.id, cand);
                      onClose();
                    }}
                  >
                    <div className="picker-thumb-img-box">
                      <img
                        src={cand.url}
                        alt={cand.title}
                        referrerPolicy="no-referrer"
                      />
                    </div>
                    <span className="picker-thumb-meta">
                      {cand.license || (cand.source === 'wikipedia' ? 'Wikipedia' : 'Wikimedia Commons')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="upload-divider">
            <div>
              <div style={{ fontSize: '14px', fontWeight: 600 }}>নিজের ছবি ব্যবহার করুন</div>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                ক্যামেরা বা গ্যালারি থেকে (সর্বোচ্চ ৫০০ পিক্সেল)
              </div>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={handleFileChange}
              />
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
              >
                <UploadIcon />
                <span>{uploading ? 'সংরক্ষণ হচ্ছে...' : 'ছবি আপলোড'}</span>
              </button>

              {(currentPhoto || hasUploadedPhoto) && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={async () => {
                    await onResetPhoto(item.id);
                    onClose();
                  }}
                >
                  ছবি মুছুন
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
