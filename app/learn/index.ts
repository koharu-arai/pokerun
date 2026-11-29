import type { LangLearn } from "./types";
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

/** 「学ぶ」コーナーの全言語データ（page.tsx の言語順に合わせる） */
export const LEARN_DATA: LangLearn[] = [
  cpp as LangLearn,
  python as LangLearn,
  javascript as LangLearn,
  typescript as LangLearn,
  java as LangLearn,
  c as LangLearn,
  ruby as LangLearn,
  go as LangLearn,
  rust as LangLearn,
  vb as LangLearn,
];

export type { LangLearn, Lesson, RefSection } from "./types";
