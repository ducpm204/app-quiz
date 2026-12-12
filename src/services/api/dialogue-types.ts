export type DialogueSummary = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  image_url: string | null;
  thumbnail_url: string | null;
  hsk_level: number;
  hsk_version: string;
  topic: { id: number; name: string; slug: string } | null;
  lines_count: number;
  ready_lines_count: number;
  preview: boolean;
  learning_objectives: string[];
};
export type DialogueSpeaker = { id: number; code: string; name: string; role_vi: string | null };
export type DialogueLine = {
  id: number;
  speaker_id: number;
  position: number;
  text: string;
  pinyin: string;
  translation_vi: string;
  pronunciation_note_vi: string | null;
  audio_url: string | null;
};
export type DialogueLesson = DialogueSummary & { speakers: DialogueSpeaker[]; lines: DialogueLine[] };
