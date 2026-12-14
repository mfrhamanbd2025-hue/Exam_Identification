export interface FieldDef {
  k: string;
  l: string;
  long?: number;
}

export interface RawItem {
  v: Record<string, string>;
  img?: string;
  alt?: Record<string, string[]>;
  emoji?: string;
  hint?: string;
}

export interface Category {
  id: string;
  title: string;
  icon: string;
  fields: FieldDef[];
  items: RawItem[];
}

export interface QuizItem {
  id: string;
  categoryId: string;
  categoryTitle: string;
  categoryIcon: string;
  fields: FieldDef[];
  v: Record<string, string>;
  img?: string;
  alt?: Record<string, string[]>;
  emoji?: string;
  hint?: string;
}

export type ExamMode = 'mcq' | 'write' | 'study';

export type QuestionCountOption = 5 | 10 | 20 | 'all';

export interface FieldResult {
  key: string;
  label: string;
  expected: string;
  userAnswer: string;
  isCorrect: boolean;
  praise?: string;
  isLong: boolean;
  isScientific: boolean;
}

export interface QuestionResult {
  item: QuizItem;
  fields: FieldResult[];
  allCorrect: boolean;
  correctCount: number;
}

export interface SavedCropPhoto {
  url: string;
  source: 'wikimedia' | 'wikipedia' | 'upload';
  artist?: string;
  license?: string;
  updatedAt: number;
}

export interface WikimediaCandidate {
  url: string;
  title: string;
  artist?: string;
  license?: string;
  source: 'wikimedia' | 'wikipedia';
}
