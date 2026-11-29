import type { LangQuiz } from "./types";
import cpp from "./cpp.json";
import python from "./python.json";
import javascript from "./javascript.json";
import typescript from "./typescript.json";
import java from "./java.json";
import c from "./c.json";
import ruby from "./ruby.json";
import go from "./go.json";
import rust from "./rust.json";
import vb from "./vb.json";

/** 「練習」コーナーの全言語データ（page.tsx の言語順に合わせる） */
export const QUIZ_DATA: LangQuiz[] = [
  cpp as LangQuiz,
  python as LangQuiz,
  javascript as LangQuiz,
  typescript as LangQuiz,
  java as LangQuiz,
  c as LangQuiz,
  ruby as LangQuiz,
  go as LangQuiz,
  rust as LangQuiz,
  vb as LangQuiz,
];

export type {
  LangQuiz,
  QuizQuestion,
  ChoiceQuestion,
  OutputQuestion,
  CodeQuestion,
} from "./types";
