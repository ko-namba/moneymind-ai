import { generateGeminiContent } from "@/lib/ai/gemini";
import { EXPENSE_ASSISTANT_RULES, buildUntrustedUserBlock } from "@/lib/rag/prompt";
import { buildRetrievedContext } from "@/lib/rag/retriever";
import type { ChatHistoryItem, ChatSource } from "@/types/chat";

/** Gemini API で家計相談に回答 */
export async function answerExpenseQuestionWithGemini(
  question: string,
  history: ChatHistoryItem[],
  sources: ChatSource[],
  summaryContext: string,
): Promise<string> {
  const response = await generateGeminiContent({
    contents: buildUntrustedUserBlock({
      summaryContext,
      retrievedContext: buildRetrievedContext(sources),
      history,
      question,
    }),
    config: {
      systemInstruction: EXPENSE_ASSISTANT_RULES,
      temperature: 0.3,
    },
  });

  return response.text?.trim() ?? "";
}
