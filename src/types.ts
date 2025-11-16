import { z } from "zod";

/**
 * Vector store type - either ChromaDB or Pinecone
 */
export type VectorStoreType = "chromadb" | "pinecone";

/**
 * Configuration for KB Client with ChromaDB
 */
export const ChromaDBConfigSchema = z.object({
  provider: z.literal("chromadb"),
  chromaUrl: z.string().optional().default("http://localhost:8000"),
  collectionName: z.string().optional().default("default"),
  openaiApiKey: z.string().min(1, "OpenAI API key is required"),
  embeddingModel: z.string().optional().default("text-embedding-3-large"),
  embeddingDimensions: z.number().optional().default(3072),
});

/**
 * Configuration for KB Client with Pinecone
 */
export const PineconeConfigSchema = z.object({
  provider: z.literal("pinecone"),
  pineconeApiKey: z.string().min(1, "Pinecone API key is required"),
  pineconeIndexName: z.string().min(1, "Pinecone index name is required"),
  namespace: z.string().optional().default("default"),
  openaiApiKey: z.string().min(1, "OpenAI API key is required"),
  embeddingModel: z.string().optional().default("text-embedding-3-large"),
  embeddingDimensions: z.number().optional().default(3072),
});

/**
 * Combined KB Config Schema
 */
export const KBConfigSchema = z.discriminatedUnion("provider", [
  ChromaDBConfigSchema,
  PineconeConfigSchema,
]);

export type ChromaDBConfig = z.infer<typeof ChromaDBConfigSchema>;
export type PineconeConfig = z.infer<typeof PineconeConfigSchema>;
export type KBConfig = z.infer<typeof KBConfigSchema>;

/**
 * Data to add to KB
 */
export interface AddDataParams {
  text: string;
  metadata?: Record<string, any>;
  externalId?: string;
}

/**
 * Result of adding data
 */
export interface AddDataResult {
  id: string;
  success: boolean;
  message?: string;
}

/**
 * Search/Get data params
 */
export interface GetDataParams {
  query: string;
  topK?: number;
  filter?: Record<string, any>;
  namespace?: string; // For Pinecone
  collectionName?: string; // For ChromaDB
}

/**
 * Single search result
 */
export interface KBDataItem {
  id: string;
  score: number;
  text?: string;
  metadata?: Record<string, any>;
}

/**
 * Search results
 */
export interface GetDataResult {
  items: KBDataItem[];
  total: number;
}

/**
 * Vector store adapter interface
 */
export interface IVectorStore {
  upsert(id: string, vector: number[], metadata: Record<string, any>): Promise<void>;
  search(vector: number[], topK: number, filter?: Record<string, any>): Promise<KBDataItem[]>;
  deleteOne(id: string): Promise<void>;
  deleteAll(): Promise<void>;
  getStats(): Promise<{ vectorCount: number }>;
}
