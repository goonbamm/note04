export type NoteCategory = '기획' | '방향성' | '피드백' | '메모';

export interface NoteSection {
  id: string;
  heading: string;
  body: string;
}

export interface FeedbackItem {
  id: string;
  text: string;
  done: boolean;
  quote?: string;
}

export interface IdeaNote {
  id: string;
  number: number;
  date: string;
  category: NoteCategory;
  tags: string[];
  title: string;
  sections: NoteSection[];
  feedbacks: FeedbackItem[];
  updatedAt: number;
}

export type AppView = 'editor' | 'archive' | 'focus';
export type ThemeMode = 'light' | 'obsidian';
export type OpticsMode = 'liquid' | 'blur';

export interface OpticsConfig {
  refract: number;
  bevel: number;
  frost: number;
  aberration: number;
}
