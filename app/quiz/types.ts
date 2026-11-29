// 「練習」コーナーの問題データ型定義。
// 各言語のデータは app/quiz/<lang>.json にこの形で入っている。

/** 選択問題：4択。answer は choices の正解インデックス */
export type ChoiceQuestion = {
  type: "choice";
  /** 問題文 */
  question: string;
  /** 提示するコード（あれば） */
  code?: string;
  /** コードへの標準入力（あれば表示する） */
  stdin?: string;
  /** 選択肢（4つ） */
  choices: string[];
  /** 正解のインデックス（0始まり） */
  answer: number;
  /** 短い解説 */
  explanation: string;
};

/** 記述問題（出力を書く）：コードの実行結果を入力して自動採点 */
export type OutputQuestion = {
  type: "output";
  /** 問題文 */
  question: string;
  /** 提示するコード */
  code: string;
  /** コードへの標準入力（あれば） */
  stdin?: string;
  /** 正解の標準出力 */
  expected: string;
  /** 短い解説 */
  explanation: string;
};

/** 記述問題（コードを書く）：書いたコードを実行して自動採点 */
export type CodeQuestion = {
  type: "code";
  /** お題 */
  question: string;
  /** 入力の例（表示用） */
  exampleStdin?: string;
  /** 出力の例（表示用） */
  exampleOutput?: string;
  /** 採点に使う標準入力 */
  stdin: string;
  /** 採点に使う入力に対する期待出力 */
  expected: string;
  /** 最初から入力欄に入っている雛形コード */
  starter?: string;
  /** 短い解説（模範解答の方針） */
  explanation: string;
};

export type QuizQuestion = ChoiceQuestion | OutputQuestion | CodeQuestion;

export type LangQuiz = {
  /** page.tsx の言語IDと一致させる（cpp / python / javascript / typescript / java / c / ruby / go / rust / vb） */
  id: string;
  /** 表示名（例: "C++"） */
  label: string;
  questions: QuizQuestion[];
};
