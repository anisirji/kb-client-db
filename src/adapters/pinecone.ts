import { Pinecone } from "@pinecone-database/pinecone";
import type { IVectorStore, KBDataItem, PineconeConfig } from "../types";

/**
 * Pinecone Vector Store Adapter
 */
export class PineconeStore implements IVectorStore {
  private pinecone: Pinecone;
  private index: any;
  private namespace: string;

  constructor(config: PineconeConfig) {
    this.pinecone = new Pinecone({
      apiKey: config.pineconeApiKey,
    });
    this.index = this.pinecone.index(config.pineconeIndexName);
    this.namespace = config.namespace;
  }

  async upsert(id: string, vector: number[], metadata: Record<string, any>): Promise<void> {
    try {
      await this.index.namespace(this.namespace).upsert([
        {
          id,
          values: vector,
          metadata,
        },
      ]);
    } catch (error) {
      throw new Error(
        `Failed to upsert to Pinecone: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async search(
    vector: number[],
    topK: number,
    filter?: Record<string, any>
  ): Promise<KBDataItem[]> {
    try {
      const searchResult = await this.index.namespace(this.namespace).query({
        vector,
        topK,
        includeMetadata: true,
        filter,
      });

      const items: KBDataItem[] = (searchResult.matches || []).map((match: any) => ({
        id: match.id,
        score: match.score,
        text: match.metadata?.text,
        metadata: match.metadata,
      }));

      return items;
    } catch (error) {
      throw new Error(
        `Failed to search Pinecone: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async deleteOne(id: string): Promise<void> {
    try {
      await this.index.namespace(this.namespace).deleteOne(id);
    } catch (error) {
      throw new Error(
        `Failed to delete from Pinecone: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async deleteAll(): Promise<void> {
    try {
      await this.index.namespace(this.namespace).deleteAll();
    } catch (error) {
      throw new Error(
        `Failed to delete all from Pinecone: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async getStats(): Promise<{ vectorCount: number }> {
    try {
      const stats = await this.index.describeIndexStats();
      const namespaceStats = stats.namespaces?.[this.namespace];
      return {
        vectorCount: namespaceStats?.vectorCount || 0,
      };
    } catch (error) {
      return { vectorCount: 0 };
    }
  }
}
