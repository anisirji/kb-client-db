import OpenAI from "openai";
import crypto from "crypto";
import type {
  KBConfig,
  AddDataParams,
  AddDataResult,
  GetDataParams,
  GetDataResult,
  IVectorStore,
} from "./types";
import { KBConfigSchema } from "./types";
import { ChromaDBStore } from "./adapters/chromadb";
import { PineconeStore } from "./adapters/pinecone";

export * from "./types";

/**
 * Simple Knowledge Base Client
 *
 * Supports both ChromaDB and Pinecone as vector stores
 *
 * @example ChromaDB
 * ```typescript
 * const kb = new KBClient({
 *   provider: 'chromadb',
 *   chromaUrl: 'http://localhost:8000',
 *   collectionName: 'my-collection',
 *   openaiApiKey: process.env.OPENAI_API_KEY,
 * });
 * ```
 *
 * @example Pinecone
 * ```typescript
 * const kb = new KBClient({
 *   provider: 'pinecone',
 *   pineconeApiKey: process.env.PINECONE_API_KEY,
 *   pineconeIndexName: 'my-index',
 *   openaiApiKey: process.env.OPENAI_API_KEY,
 *   namespace: 'user-123',
 * });
 * ```
 */
export class KBClient {
  private config: KBConfig;
  private vectorStore: IVectorStore;
  private openai: OpenAI;

  constructor(config: KBConfig) {
    // Validate config
    this.config = KBConfigSchema.parse(config);

    // Initialize OpenAI
    this.openai = new OpenAI({
      apiKey: this.config.openaiApiKey,
    });

    // Initialize vector store based on provider
    if (this.config.provider === "chromadb") {
      this.vectorStore = new ChromaDBStore(this.config);
    } else {
      this.vectorStore = new PineconeStore(this.config);
    }
  }

  /**
   * Add data to knowledge base
   *
   * @param params - Data to add
   * @returns Result with ID and success status
   */
  async addData(params: AddDataParams): Promise<AddDataResult> {
    try {
      const { text, metadata = {}, externalId } = params;

      // Generate hash for deduplication
      const contentHash = this.generateHash(text);

      // Use external ID if provided, otherwise use hash
      const id = externalId || `kb_${contentHash}`;

      // Generate embedding
      const embeddingResponse = await this.openai.embeddings.create({
        model: this.config.embeddingModel,
        input: text,
        dimensions: this.config.embeddingDimensions,
      });

      const vector = embeddingResponse.data[0].embedding;

      // Prepare metadata
      const vectorMetadata = {
        ...metadata,
        text, // Store original text in metadata
        contentHash,
        addedAt: new Date().toISOString(),
      };

      // Upsert to vector store
      await this.vectorStore.upsert(id, vector, vectorMetadata);

      return {
        id,
        success: true,
        message: "Data added successfully",
      };
    } catch (error) {
      return {
        id: "",
        success: false,
        message: error instanceof Error ? error.message : "Failed to add data",
      };
    }
  }

  /**
   * Add multiple data items in batch
   *
   * @param items - Array of data items to add
   * @returns Array of results
   */
  async addDataBatch(items: AddDataParams[]): Promise<AddDataResult[]> {
    const results: AddDataResult[] = [];

    for (const item of items) {
      const result = await this.addData(item);
      results.push(result);
    }

    return results;
  }

  /**
   * Get data from knowledge base using semantic search
   *
   * @param params - Search parameters
   * @returns Search results
   */
  async getData(params: GetDataParams): Promise<GetDataResult> {
    try {
      const { query, topK = 10, filter } = params;

      // Generate query embedding
      const embeddingResponse = await this.openai.embeddings.create({
        model: this.config.embeddingModel,
        input: query,
        dimensions: this.config.embeddingDimensions,
      });

      const queryVector = embeddingResponse.data[0].embedding;

      // Search in vector store
      const items = await this.vectorStore.search(queryVector, topK, filter);

      return {
        items,
        total: items.length,
      };
    } catch (error) {
      console.error("Failed to get data:", error);
      return {
        items: [],
        total: 0,
      };
    }
  }

  /**
   * Delete data by ID
   *
   * @param id - ID of the data to delete
   */
  async deleteData(id: string): Promise<boolean> {
    try {
      await this.vectorStore.deleteOne(id);
      return true;
    } catch (error) {
      console.error("Failed to delete data:", error);
      return false;
    }
  }

  /**
   * Delete all data in collection/namespace
   */
  async deleteAll(): Promise<boolean> {
    try {
      await this.vectorStore.deleteAll();
      return true;
    } catch (error) {
      console.error("Failed to delete all data:", error);
      return false;
    }
  }

  /**
   * Generate content hash for deduplication
   */
  private generateHash(content: string): string {
    return crypto.createHash("sha256").update(content).digest("hex").substring(0, 16);
  }

  /**
   * Get stats about the collection/namespace
   */
  async getStats(): Promise<{
    vectorCount: number;
  }> {
    try {
      const stats = await this.vectorStore.getStats();
      return stats;
    } catch (error) {
      console.error("Failed to get stats:", error);
      return {
        vectorCount: 0,
      };
    }
  }
}
