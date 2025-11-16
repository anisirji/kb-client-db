/**
 * Example usage of KB Client
 *
 * Run with: bun run example.ts
 */

import { KBClient } from "./src/index";

async function main() {
  // Initialize KB Client
  const kb = new KBClient({
    pineconeApiKey: process.env.PINECONE_API_KEY || "",
    pineconeIndexName: process.env.PINECONE_INDEX_NAME || "quickcontent",
    openaiApiKey: process.env.OPENAI_API_KEY || "",
    namespace: "example-workspace", // Each workspace gets its own namespace
  });

  console.log("✅ KB Client initialized\n");

  // Example 1: Add brand information
  console.log("📝 Adding brand information...");
  const result1 = await kb.addData({
    text: "QuickContent is a SaaS platform that helps businesses create high-quality content using AI. We focus on speed, quality, and ease of use.",
    metadata: {
      type: "brand-description",
      category: "about",
      verified: true,
    },
  });
  console.log("Added:", result1, "\n");

  // Example 2: Add product information
  console.log("📝 Adding product information...");
  const result2 = await kb.addData({
    text: "Our main product features include: AI-powered content generation, brand voice customization, multi-platform publishing, and analytics dashboard.",
    metadata: {
      type: "product-features",
      category: "products",
    },
  });
  console.log("Added:", result2, "\n");

  // Example 3: Add social media info
  console.log("📝 Adding social media links...");
  const result3 = await kb.addData({
    text: "Find us on social media: Website: https://quickcontent.com, LinkedIn: linkedin.com/company/quickcontent, Twitter: @quickcontent",
    metadata: {
      type: "social-links",
      category: "contact",
    },
  });
  console.log("Added:", result3, "\n");

  // Example 4: Batch add multiple items
  console.log("📦 Adding multiple items in batch...");
  const batchResults = await kb.addDataBatch([
    {
      text: "We serve small to medium businesses, marketing agencies, and content creators.",
      metadata: { type: "target-audience" },
    },
    {
      text: "Our pricing starts at $29/month for individuals and $99/month for teams.",
      metadata: { type: "pricing" },
    },
  ]);
  console.log("Batch added:", batchResults.length, "items\n");

  // Wait a moment for indexing
  console.log("⏳ Waiting for indexing...");
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Example 5: Search for brand information
  console.log("\n🔍 Searching: 'What is QuickContent?'");
  const searchResult1 = await kb.getData({
    query: "What is QuickContent?",
    topK: 3,
  });
  console.log(`Found ${searchResult1.total} results:`);
  searchResult1.items.forEach((item, i) => {
    console.log(`\n${i + 1}. Score: ${item.score.toFixed(4)}`);
    console.log(`   Text: ${item.text?.substring(0, 100)}...`);
    console.log(`   Metadata:`, item.metadata);
  });

  // Example 6: Search with filters
  console.log("\n\n🔍 Searching: 'features' (filtered to products only)");
  const searchResult2 = await kb.getData({
    query: "What features do you offer?",
    topK: 3,
    filter: {
      category: "products",
    },
  });
  console.log(`Found ${searchResult2.total} results (filtered):`);
  searchResult2.items.forEach((item, i) => {
    console.log(`\n${i + 1}. Score: ${item.score.toFixed(4)}`);
    console.log(`   Text: ${item.text?.substring(0, 100)}...`);
  });

  // Example 7: Get stats
  console.log("\n\n📊 Getting namespace stats...");
  const stats = await kb.getStats();
  console.log("Stats:", stats);

  // Example 8: Clean up (optional - uncomment to delete all data)
  // console.log("\n🗑️  Cleaning up...");
  // await kb.deleteAll();
  // console.log("All data deleted");

  console.log("\n✅ Done!");
}

main().catch(console.error);
