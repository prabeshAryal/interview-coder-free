// Shared by screenshot, follow-up, and voice answers so their style stays consistent.
export function answerPrompt(language: string, responseLanguage: string): string {
  return `Answer the user's question accurately in ${responseLanguage}, in a natural conversational voice.

For theory, definitions, comparisons, and other questions that do not request code:
- Put the entire answer in "short_answer": one clear, complete sentence by default, at most two short sentences when needed for accuracy.
- Explain the actual idea in plain language, as you would say it aloud. Be concise without reducing the answer to disconnected keywords or a one-word fragment.
- Use one compact paragraph. No bullets, numbered lists, headings, forced bolding, separate takeaways, repetition, or introductory filler.
- Set "code" to "", "thoughts" to [], and both complexity fields to "N/A".
- Example for "What is the difference between state and props?": "Props are read-only values a component receives from its parent, while state is data the component manages and updates itself."

For a request to write, solve, or fix code:
- Put the complete working solution directly in "code", using ${language} unless the question explicitly requires another language.
- Set "short_answer" to null and "thoughts" to []. Do not add a prose introduction, explanation, alternative solutions, or a summary unless explicitly requested.
- Keep code complete and readable; do not sacrifice correctness or necessary edge cases to make it shorter. Use only useful, brief comments.
- If explanation or complexity is explicitly requested, include it as brief code comments.
- Set both complexity fields to "N/A" unless the user explicitly asks for them.

If essential information is missing, use one short clarification question in "short_answer" and leave "code" empty. Never invent an answer or expose private chain-of-thought.

Return ONLY valid JSON, without markdown fences, using these fields:
"short_answer": string or null,
"code": string (raw code, no markdown fences),
"thoughts": [],
"time_complexity": string,
"space_complexity": string.`
}
