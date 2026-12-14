import { getAIProvider, getGeminiKeyIssue, isGeminiEnabled } from "@/lib/ai/config";
import { isRecoverableAIError, toGeminiUserMessage } from "@/lib/ai/errors";
import { isGeminiQuotaError } from "@/lib/ai/gemini";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { ChatPromptTemplate } from "@langchain/core/prompts";
import { RunnableSequence } from "@langchain/core/runnables";
import { ChatOpenAI } from "@langchain/openai";
import { answerExpenseQuestionWithGemini } from "@/lib/rag/chat-gemini";
import { answerExpenseQuestionFree } from "@/lib/rag/chat-free";
import { EXPENSE_ASSISTANT_RULES, buildUntrustedUserBlock } from "@/lib/rag/prompt";
import {
  buildRetrievedContext,
  buildSummaryContext,
  retrieveRelevantExpenses,
} from "@/lib/rag/retriever";
import type { ChatHistoryItem, ChatResponse } from "@/types/chat";

async function answerExpenseQuestionWithOpenAI(
  question: string,
  history: ChatHistoryItem[],
  sources: Awaited<ReturnType<typeof retrieveRelevantExpenses>>,
  summaryContext: string,
): Promise<string> {
  const userBlock = buildUntrustedUserBlock({
    summaryContext,
    retrievedContext: buildRetrievedContext(sources),
    history,
    question,
  }).replaceAll("{", "{{").replaceAll("}", "}}");

  const prompt = ChatPromptTemplate.fromMessages([
    ["system", EXPENSE_ASSISTANT_RULES],
    ["human", userBlock],
  ]);

  const model = new ChatOpenAI({
    model: "gpt-4o-mini",
    temperature: 0.3,
  });

  const chain = RunnableSequence.from([
    prompt,
    model,
    new StringOutputParser(),
  ]);

  return chain.invoke({});
}

async function generateAnswer(
  question: string,
  history: ChatHistoryItem[],
  sources: Awaited<ReturnType<typeof retrieveRelevantExpenses>>,
  summaryContext: string,
  viewerKey: string,
): Promise<string> {
  const provider = getAIProvider();
  const attempts: Array<() => Promise<string>> = [];

  if (provider === "gemini") {
    const keyIssue = getGeminiKeyIssue();
    if (keyIssue) {
      throw new Error(keyIssue);
    }

    attempts.push(() =>
      answerExpenseQuestionWithGemini(question, history, sources, summaryContext),
    );
  } else if (provider === "openai") {
    attempts.push(() =>
      answerExpenseQuestionWithOpenAI(question, history, sources, summaryContext),
    );
    if (isGeminiEnabled()) {
      attempts.push(() =>
        answerExpenseQuestionWithGemini(question, history, sources, summaryContext),
      );
    }
  }

  for (const attempt of attempts) {
    try {
      return await attempt();
    } catch (error) {
      const geminiMessage = toGeminiUserMessage(error);
      if (
        geminiMessage &&
        provider === "gemini" &&
        !isGeminiQuotaError(error)
      ) {
        throw new Error(geminiMessage);
      }

      if (!isRecoverableAIError(error)) {
        throw error;
      }
      console.warn("AI プロバイダーが失敗したため次の手段を試します:", error);
    }
  }

  return answerExpenseQuestionFree(question, sources, viewerKey);
}

export async function answerExpenseQuestion(
  question: string,
  history: ChatHistoryItem[] = [],
  viewerKey: string,
): Promise<ChatResponse> {
  const [sources, summaryContext] = await Promise.all([
    retrieveRelevantExpenses(question, viewerKey),
    buildSummaryContext(viewerKey),
  ]);

  const provider = getAIProvider();

  if (provider === "free") {
    const answer = await answerExpenseQuestionFree(question, sources, viewerKey);
    return { answer, sources };
  }

  try {
    const answer = await generateAnswer(
      question,
      history,
      sources,
      summaryContext,
      viewerKey,
    );

    if (sources.length === 0) {
      return {
        answer:
          answer.trim() ||
          "関連する支出データが見つかりませんでした。まず支出を登録してから、再度質問してください。",
        sources: [],
      };
    }

    return {
      answer: answer.trim(),
      sources,
    };
  } catch {
    const answer = await answerExpenseQuestionFree(question, sources, viewerKey);
    return { answer, sources };
  }
}
