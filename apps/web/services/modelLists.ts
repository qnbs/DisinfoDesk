import type { AIProvider } from '../types';

/** A model that the provider offers right now. */
export interface AvailableModel {
  id: string;
  /** The name that the provider gives it. */
  label?: string;
}

interface ModelList {
  data?: { id: string; display_name?: string }[];
  models?: { name: string; displayName?: string; supportedGenerationMethods?: string[] }[];
}

/** The lists also contain models for pictures, speech, search vectors and robots, which cannot write an answer. */
const NOT_FOR_TEXT = /image|banana|imagine|video|veo|lyria|tts|audio|live|voice|transcribe|translate|embedding|robotics|computer-use/i;

const READERS: Partial<Record<AIProvider, (list: ModelList) => AvailableModel[]>> = {
  gemini: ({ models = [] }) => models
    .filter(({ supportedGenerationMethods: methods }) => !methods || methods.includes('generateContent'))
    .map(({ name, displayName }) => ({ id: name.replace(/^models\//, ''), label: displayName })),
  ollama: ({ models = [] }) => models.map(({ name }) => ({ id: name.replace(/:latest$/, '') })),
};
const readData = ({ data = [] }: ModelList): AvailableModel[] => data.map(({ id, display_name }) => ({ id, label: display_name }));

/** The models in the answer of a list-models endpoint. What is installed locally is the user's choice and not filtered. */
export function availableModels(provider: AIProvider, list: ModelList): AvailableModel[] {
  const all = (READERS[provider] ?? readData)(list);
  return provider === 'ollama' ? all : all.filter(({ id }) => !NOT_FOR_TEXT.test(id));
}
