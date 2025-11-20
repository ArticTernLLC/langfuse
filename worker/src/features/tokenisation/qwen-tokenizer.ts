// Qwen tokenizer implementation using @huggingface/transformers
// This is async-only since Transformers.js requires async operations
import { AutoTokenizer } from "@huggingface/transformers";
import { logger } from "@langfuse/shared/src/server";

// Cache for Qwen tokenizers (similar to OpenAI's cachedTokenizerByModel)
interface QwenTokenizerCache {
  [modelName: string]: Promise<
    Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>>
  >;
}
const cachedQwenTokenizers: QwenTokenizerCache = {};

/**
 * Get or load a Qwen tokenizer for the given model name
 * Similar to OpenAI's getTokensByModel pattern with caching
 */
async function getQwenTokenizer(
  modelName: string,
): Promise<
  Awaited<ReturnType<typeof AutoTokenizer.from_pretrained>> | undefined
> {
  try {
    // Check cache first
    if (!cachedQwenTokenizers[modelName]) {
      // Load tokenizer asynchronously and cache the promise
      // Note: @huggingface/transformers doesn't support trust_remote_code option
      // If the model requires custom code, it should be handled by the library automatically
      cachedQwenTokenizers[modelName] = AutoTokenizer.from_pretrained(
        modelName,
      );
    }

    return await cachedQwenTokenizers[modelName];
  } catch (error) {
    logger.error(
      `Failed to load Qwen tokenizer for model ${modelName}:`,
      error,
    );
    return undefined;
  }
}

/**
 * Tokenize text using Qwen tokenizer
 * Returns the number of tokens (length of input_ids)
 */
export async function qwenTokenCountAsync(
  modelName: string,
  text: string,
): Promise<number | undefined> {
  try {
    const tokenizer = await getQwenTokenizer(modelName);
    if (!tokenizer) {
      return undefined;
    }

    const encoded = await tokenizer(text);
    const tokenCount = encoded.input_ids.length;

    logger.debug(`Tokenized ${tokenCount} tokens for Qwen model ${modelName}`);
    return tokenCount;
  } catch (error) {
    logger.error(
      `Failed to tokenize text with Qwen tokenizer ${modelName}:`,
      error,
    );
    return undefined;
  }
}

/**
 * Free all cached Qwen tokenizers (similar to freeAllTokenizers for OpenAI)
 */
export function freeAllQwenTokenizers(): void {
  // Clear the cache - tokenizers will be reloaded if needed
  Object.keys(cachedQwenTokenizers).forEach((key) => {
    delete cachedQwenTokenizers[key];
  });
}
