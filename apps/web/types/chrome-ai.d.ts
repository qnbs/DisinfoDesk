/**
 * Chrome Built-in AI (Prompt API / LanguageModel) — ambient types.
 * @see https://developer.chrome.com/docs/ai/built-in-apis
 */

export type LanguageModelAvailability =
  | 'unavailable'
  | 'downloadable'
  | 'downloading'
  | 'available';

export interface LanguageModelCreateOptions {
  signal?: AbortSignal;
  monitor?: (monitor: LanguageModelDownloadMonitor) => void;
  initialPrompts?: LanguageModelPrompt[];
  expectedInputs?: LanguageModelLanguageOption[];
  expectedOutputs?: LanguageModelLanguageOption[];
  topK?: number;
  temperature?: number;
}

export interface LanguageModelLanguageOption {
  type: 'text';
  languages: string[];
}

export interface LanguageModelPrompt {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface LanguageModelDownloadMonitor extends EventTarget {
  addEventListener(
    type: 'downloadprogress',
    listener: (ev: LanguageModelDownloadProgressEvent) => void
  ): void;
}

export interface LanguageModelDownloadProgressEvent extends Event {
  loaded: number;
  total?: number;
}

export interface LanguageModelSession {
  prompt(input: string, options?: { signal?: AbortSignal }): Promise<string>;
  promptStreaming(
    input: string,
    options?: { signal?: AbortSignal }
  ): AsyncIterable<string>;
  destroy(): void;
}

export interface LanguageModelStatic {
  availability(options?: {
    expectedInputs?: LanguageModelLanguageOption[];
    expectedOutputs?: LanguageModelLanguageOption[];
  }): Promise<LanguageModelAvailability>;
  create(options?: LanguageModelCreateOptions): Promise<LanguageModelSession>;
}

declare global {
  interface Window {
    LanguageModel?: LanguageModelStatic;
  }
  var LanguageModel: LanguageModelStatic | undefined;
}

export {};
