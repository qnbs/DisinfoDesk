import { createApi, fakeBaseQuery, retry } from '@reduxjs/toolkit/query/react';
import { Theory, Language, AppError, SatireOptions, AIProvider } from '../../types';
import { sanitizeAIOutput } from '../../services/aiGuardService';
import {
  analyzeTheoryRouted,
  generateSatireRouted,
  generateTheoryImageRouted,
  type AIRequestConfig,
} from '../../services/aiOrchestrationService';

const retryingBaseQuery = retry(fakeBaseQuery<AppError>(), { maxRetries: 2 });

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
  forceRefresh?: boolean;
}

function sanitizeTheoryDetail(data: Awaited<ReturnType<typeof analyzeTheoryRouted>>) {
  return {
    ...data,
    fullDescription: sanitizeAIOutput(data.fullDescription || ''),
    originStory: sanitizeAIOutput(data.originStory || ''),
    debunking: sanitizeAIOutput(data.debunking || ''),
    scientificConsensus: sanitizeAIOutput(data.scientificConsensus || ''),
  };
}

function toOrchestrationConfig(args: AnalyzeTheoryArgs): AIRequestConfig {
  return {
    provider: args.provider,
    model: args.model,
    temperature: args.temp,
    thinkingBudget: args.budget,
    ollamaEndpoint: args.ollamaEndpoint,
    forceRefresh: args.forceRefresh,
  };
}

function mapAiError(error: unknown) {
  const err = error as Error;
  if (/API key|permission|PROVIDER_(MODEL_NOT_FOUND|REFUSED|TRUNCATED)/.test(err.message ?? '')) {
    retry.fail({ message: err.message, stack: err.stack, code: err.name });
  }
  return { error: { message: err.message, stack: err.stack, code: err.name } };
}

export const aiApi = createApi({
  reducerPath: 'aiApi',
  baseQuery: retryingBaseQuery,
  tagTypes: [TAGS.ANALYSIS, TAGS.IMAGE, TAGS.SATIRE],
  refetchOnMountOrArgChange: 300,

  endpoints: (builder) => ({
    analyzeTheory: builder.query({
      queryFn: async (args: AnalyzeTheoryArgs) => {
        try {
          const data = await analyzeTheoryRouted(
            args.theory,
            args.language,
            toOrchestrationConfig(args)
          );
          return { data: sanitizeTheoryDetail(data) };
        } catch (error) {
          return mapAiError(error);
        }
      },
      providesTags: (result, _error, { theory, language, provider }) =>
        result
          ? [{ type: TAGS.ANALYSIS, id: `${theory.id}_${language}_${provider}` }]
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
      }) => {
        try {
          const data = await generateTheoryImageRouted(theory, language, config);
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
      }) => {
        try {
          const data = await generateSatireRouted(language, options, config);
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
