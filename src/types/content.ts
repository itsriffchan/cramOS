export type Id = string;
export type YearLevel = 1 | 2 | 3;
export type Difficulty = 'easy' | 'medium' | 'hard';
export type QuestionType = 'single-choice' | 'multi-choice' | 'fill-blanks' | 'dropdown';

export interface Source {
  id: Id; title: string; attribution: string; license: string;
  permission: 'original' | 'licensed' | 'public-domain' | 'permission-granted';
  url?: string; locator?: string;
}
export interface Media {
  id: Id; type: 'image'; src: string; alt: string; decorative: boolean;
  sourceId: Id; width: number; height: number; caption?: string;
}
interface Header {
  formatVersion: '1.0.0'; id: Id; revision: number; title: string;
  description?: string; tags?: string[];
}
export interface Topic { id: Id; title: string; description?: string }
export interface Subject extends Header {
  kind: 'subject'; yearLevels: YearLevel[]; topics: Topic[]; courseCode?: string;
}
export interface ReviewerBlock {
  id: Id; type: 'text' | 'example' | 'summary'; body: string;
  heading?: string; sourceIds?: Id[]; media?: Media[];
}
export interface Reviewer extends Header {
  kind: 'reviewer'; subjectId: Id; topicIds: Id[]; sources?: Source[];
  sections: {id: Id; heading: string; blocks: ReviewerBlock[]; selfCheckQuestionIds?: Id[]}[];
}
export interface Choice { id: Id; text: string }
interface QuestionBase {
  id: Id; topicIds: Id[]; difficulty: Difficulty; prompt: string; points: number;
  explanation: string; sourceIds: Id[]; tags?: string[]; media?: Media[];
}
export interface SingleChoiceQuestion extends QuestionBase {
  type: 'single-choice'; choices: Choice[]; correctChoiceId: Id;
}
export interface MultiChoiceQuestion extends QuestionBase {
  type: 'multi-choice'; choices: Choice[]; correctChoiceIds: Id[];
}
export interface FillBlanksQuestion extends QuestionBase {
  type: 'fill-blanks';
  blanks: {id: Id; label: string; acceptedAnswers: string[]; normalization: {trim: boolean; caseSensitive: boolean}}[];
}
export interface DropdownQuestion extends QuestionBase {
  type: 'dropdown'; slots: {id: Id; label: string; options: Choice[]; correctOptionId: Id}[];
}
export type Question = SingleChoiceQuestion | MultiChoiceQuestion | FillBlanksQuestion | DropdownQuestion;
export type QuestionResponse =
  | { type: 'single-choice'; choiceId: Id | null }
  | { type: 'multi-choice'; choiceIds: Id[] }
  | { type: 'fill-blanks'; values: Record<Id, string> }
  | { type: 'dropdown'; values: Record<Id, string | null> };
export interface QuestionBank extends Header {
  kind: 'question-bank'; subjectId: Id; sources: Source[]; questions: Question[];
}
export interface Filters { topicIds: Id[]; difficulties: Difficulty[]; questionTypes: QuestionType[]; tags: string[] }
export interface StudySettings {
  presentation: 'single'; questionOrder: 'authored' | 'shuffled'; shuffleChoices: boolean;
  navigation: 'free' | 'forward-only'; allowExamMode: boolean; allowSkip: boolean; allowFlag: boolean;
  timing: {mode: 'elapsed'; pauseAllowed: false};
  reveal: {answers: 'after-submit'; explanations: 'after-submit'};
  scoring: {method: 'all-or-nothing'; passingPercent: number}; retakes: 'unlimited';
}
export interface Assessment extends Header {
  kind: 'assessment'; subjectId: Id;
  selection: {strategy: 'fixed'; questionIds: Id[]}; settings: StudySettings;
}
export interface PracticeExam extends Header {
  kind: 'practice-exam'; subjectId: Id;
  selection: {strategy: 'generated'; bankIds: Id[]; filters: Filters; count: {min: number; max: number; default: number}};
  settings: StudySettings;
}
export type ContentDocument = Subject | Reviewer | QuestionBank | Assessment | PracticeExam;
export interface ContentFile { file: string; text: string }
export interface ContentEntry { file: string; document: ContentDocument }
export interface ContentIssue { file: string; pointer: string; code: string; message: string }
export interface ContentManifest {
  formatVersion: '1.0.0';
  subjects: Subject[];
  resources: {id: Id; kind: ContentDocument['kind']; title: string; revision: number; subjectId: Id; tags: string[]; url: string; selfCheckBankIds?: Id[]; questionBankIds?: Id[]}[];
}
export type ContentResource = ContentManifest['resources'][number];
