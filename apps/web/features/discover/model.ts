// Types and helpers for the discovery flow. These mirror the backend's discover/message and
// discover/finalize responses (backend packages/shared/src/schemas/agent.ts).

export const MAX_MESSAGE_CHARS = 4000;

export interface DiscoverQuestion {
  id: string;
  text: string;
  defaultAnswer: string;
  options?: string[];
}

export interface SpecDraft {
  name?: string;
  summary?: string;
  users?: string[];
  goals?: string[];
  functionalRequirements?: Array<{ id: string; text: string }>;
  nonFunctionalRequirements?: Array<{ id: string; text: string; slo?: string }>;
  constraints?: string[];
  openQuestions?: string[];
}

export interface DiscoverResponse {
  reply: string;
  questions: DiscoverQuestion[];
  specDraft: SpecDraft;
  isComplete: boolean;
}

/** Answers start as the model's default, so the user can accept them with one click. */
export function initialAnswers(questions: DiscoverQuestion[]): Record<string, string> {
  return Object.fromEntries(questions.map((q) => [q.id, q.defaultAnswer]));
}

/**
 * Builds the message for one round: each question with its answer, plus free brainstorming text.
 * Blank answers are skipped. Returns an error instead of a message that the API would reject.
 */
export function buildRoundMessage(
  questions: DiscoverQuestion[],
  answers: Record<string, string>,
  extra: string,
): { message: string } | { error: string } {
  const lines: string[] = [];
  for (const q of questions) {
    const answer = (answers[q.id] ?? "").trim();
    if (answer.length > 0) lines.push(`${q.text}\nAnswer: ${answer}`);
  }
  const brainstorm = extra.trim();
  if (brainstorm.length > 0) lines.push(`Additional ideas: ${brainstorm}`);
  const message = lines.join("\n\n");
  if (message.length === 0) return { error: "Write an answer or an idea first." };
  if (message.length > MAX_MESSAGE_CHARS) {
    return { error: `Too long: ${message.length} of ${MAX_MESSAGE_CHARS} characters. Shorten an answer.` };
  }
  return { message };
}

/** Counts the sections that have content, for the progress bar. */
export function specProgress(draft: SpecDraft): { filled: number; total: number } {
  const checks = [
    Boolean(draft.name),
    Boolean(draft.summary),
    (draft.users?.length ?? 0) > 0,
    (draft.goals?.length ?? 0) > 0,
    (draft.functionalRequirements?.length ?? 0) > 0,
    (draft.nonFunctionalRequirements?.length ?? 0) > 0,
  ];
  return { filled: checks.filter(Boolean).length, total: checks.length };
}
