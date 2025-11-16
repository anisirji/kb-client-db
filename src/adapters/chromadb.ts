import { ChromaClient, Collection } from "chromadb";
import type { IVectorStore, KBDataItem, ChromaDBConfig } from "../types";

/**
 * ChromaDB Vector Store Adapter
 */
export class ChromaDBStore implements IVectorStore {
  private client: ChromaClient;
  private collection: Collection | null = null;
  private collectionName: string;

  constructor(config: ChromaDBConfig) {
    this.client = new ChromaClient({
      path: config.chromaUrl,
    });
    this.collectionName = config.collectionName;
  }

  private async getCollection(): Promise<Collection> {
    if (this.collection) {
      return this.collection;
    }

    try {
      this.collection = await this.client.getOrCreateCollection({
        name: this.collectionName,
      });
      return this.collection;
    } catch (error) {
      throw new Error(
        `Failed to get/create collection: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async upsert(id: string, vector: number[], metadata: Record<string, any>): Promise<void> {
    try {
      const collection = await this.getCollection();

      await collection.upsert({
        ids: [id],
        embeddings: [vector],
        metadatas: [metadata],
      });
    } catch (error) {
      throw new Error(
        `Failed to upsert to ChromaDB: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async search(
    vector: number[],
    topK: number,
    filter?: Record<string, any>
  ): Promise<KBDataItem[]> {
    try {
      const collection = await this.getCollection();

      const results = await collection.query({
        queryEmbeddings: [vector],
        nResults: topK,
        where: filter,
      });

      const items: KBDataItem[] = [];

      if (results.ids && results.ids[0]) {
        for (let i = 0; i < results.ids[0].length; i++) {
          const id = results.ids[0][i];
          const distance = results.distances?.[0]?.[i] || 0;
          const metadata = results.metadatas?.[0]?.[i] || {};

          // Convert distance to similarity score (1 - distance)
          // ChromaDB returns distance, we convert to similarity
          const score = 1 - distance;

          items.push({
            id: String(id),
            score,
            text: metadata.text as string | undefined,
            metadata: metadata as Record<string, any>,
          });
        }
      }

      return items;
    } catch (error) {
      throw new Error(
        `Failed to search ChromaDB: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async deleteOne(id: string): Promise<void> {
    try {
      const collection = await this.getCollection();
      await collection.delete({
        ids: [id],
      });
    } catch (error) {
      throw new Error(
        `Failed to delete from ChromaDB: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async deleteAll(): Promise<void> {
    try {
      await this.client.deleteCollection({
        name: this.collectionName,
      });
      this.collection = null;
      // Recreate empty collection
      await this.getCollection();
    } catch (error) {
      throw new Error(
        `Failed to delete all from ChromaDB: ${error instanceof Error ? error.message : String(error)}`
      );
    }
  }

  async getStats(): Promise<{ vectorCount: number }> {
    try {
      const collection = await this.getCollection();
      const count = await collection.count();
      return { vectorCount: count };
    } catch (error) {
      return { vectorCount: 0 };
    }
  }
}
