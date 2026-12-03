import { combineSignals, executionSignal } from '../../services/hybrid/executionAccess';
import { createApi, fakeBaseQuery } from '@reduxjs/toolkit/query/react';
import { Theory, Language, AppError, SatireOptions, AIProvider, TheoryDetail } from '../../types';
import type { AIRequestConfig } from '../../services/aiOrchestrationService';
import type { HybridExecutionMode } from '../../services/hybrid/types';

export const TAGS = {
  ANALYSIS: 'Analysis' as const,
  IMAGE: 'Image' as const,
  SATIRE: 'Satire' as const,
};

export interface AnalyzeTheoryArgs {
  theory: Theory;
  language: Language;
  provider: AIProvider;
  model: string;
  temp: number;
  budget?: number;
  ollamaEndpoint?: string;
  hybridExecutionMode?: HybridExecutionMode;
  forceRefresh?: boolean;
}

const loadAiRuntime = () =>
  Promise.all([
    import('../../services/aiOrchestrationService'),
    import('../../services/aiGuardService'),
  ]);

function sanitizeTheoryDetail(data: TheoryDetail, sanitize: (text: string) => string): TheoryDetail {
  return {
    ...data,
    fullDescription: sanitize(data.fullDescription || ''),
    originStory: sanitize(data.originStory || ''),
    debunking: sanitize(data.debunking || ''),
    scientificConsensus: sanitize(data.scientificConsensus || ''),
  };
}

function toOrchestrationConfig(args: AnalyzeTheoryArgs): AIRequestConfig {
  return {
    provider: args.provider,
    model: args.model,
    temperature: args.temp,
    thinkingBudget: args.budget,
    ollamaEndpoint: args.ollamaEndpoint,
    hybridExecutionMode: args.hybridExecutionMode,
    forceRefresh: args.forceRefresh,
  };
}

function mapAiError(error: unknown) {
  const err = error as Error;
  return { error: { message: err.message, stack: err.stack, code: err.name } };
}

export const aiApi = createApi({
  reducerPath: 'aiApi',
  // Every endpoint has a queryFn, which a retry around the base query would not reach.
  baseQuery: fakeBaseQuery<AppError>(),
  tagTypes: [TAGS.ANALYSIS, TAGS.IMAGE, TAGS.SATIRE],
  refetchOnMountOrArgChange: 300,

  endpoints: (builder) => ({
    analyzeTheory: builder.query({
      queryFn: async (args: AnalyzeTheoryArgs, api) => {
        const signal = executionSignal(api.signal);
        try {
          const [{ analyzeTheoryRecord }, { sanitizeAIOutput }] = await loadAiRuntime();
          const { detail, execution } = await analyzeTheoryRecord(
            args.theory,
            args.language,
            { ...toOrchestrationConfig(args), signal }
          );
          return { data: { ...sanitizeTheoryDetail(detail, sanitizeAIOutput), execution } };
        } catch (error) {
          return mapAiError(error);
        }
      },
      providesTags: (result, _error, { theory, language, provider, hybridExecutionMode }) =>
        result
          ? [{ type: TAGS.ANALYSIS, id: `${theory.id}_${language}_${provider}_${hybridExecutionMode ?? 'selected-provider'}` }]
          : [{ type: TAGS.ANALYSIS, id: 'LIST' }],
      keepUnusedDataFor: 600,
    }),

    generateImage: builder.mutation({
      queryFn: async ({
        theory,
        language,
        config,
      }: {
        theory: Theory;
        language: Language;
        config: AIRequestConfig;
      }, api) => {
        const signal = executionSignal(config.signal ? combineSignals([api.signal, config.signal]) : api.signal);
        try {
          const { generateTheoryImageRouted } = await import('../../services/aiOrchestrationService');
          const data = await generateTheoryImageRouted(theory, language, { ...config, signal });
          return { data };
        } catch (error) {
          return mapAiError(error);
        }
      },
      invalidatesTags: (_result, _error, { theory, language }) => [
        { type: TAGS.IMAGE, id: `${theory.id}_${language}` },
      ],
    }),

    generateSatire: builder.mutation({
      queryFn: async ({
        language,
        options,
        config,
      }: {
        language: Language;
        options: SatireOptions;
        config: AIRequestConfig;
      }, api) => {
        const signal = executionSignal(config.signal ? combineSignals([api.signal, config.signal]) : api.signal);
        try {
          const [{ generateSatireRouted }, { sanitizeAIOutput }] = await loadAiRuntime();
          const data = await generateSatireRouted(language, options, { ...config, signal });
          return {
            data: {
              ...data,
              title: sanitizeAIOutput(data.title),
              content: sanitizeAIOutput(data.content),
            },
          };
        } catch (error) {
          return mapAiError(error);
        }
      },
      invalidatesTags: [{ type: TAGS.SATIRE, id: 'LIST' }],
    }),
  }),
});

export const {
  useAnalyzeTheoryQuery,
  useGenerateImageMutation,
  useGenerateSatireMutation,
} = aiApi;
