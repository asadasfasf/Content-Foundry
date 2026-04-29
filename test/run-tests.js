import assert from "node:assert/strict";
import { generateContentWorkflow } from "../src/content-agent.js";

async function main() {
  process.env.LLM_PROVIDER = "mock";

  const result = await generateContentWorkflow({
    productName: "Content Foundry",
    audience: "中小团队市场负责人",
    platform: "公众号",
    tone: "专业",
    goal: "提升品牌认知",
    differentiators: "覆盖策略到分发全流程",
    references: "试运行后效率提升明显"
  });

  assert.equal(result.meta.provider, "mock");
  assert.equal(result.intake.productName, "Content Foundry");
  assert.equal(result.strategy.contentPillars.length, 3);
  assert.match(result.article.headline, /Content Foundry/);
  assert.ok(result.article.body.length > 600);
  assert.equal(result.distribution.channels.length, 3);
  assert.equal(result.quality.score > 70, true);
  assert.equal(result.trace.length, 4);

  await assert.rejects(
    () => generateContentWorkflow({ audience: "创作者" }),
    /productName is required/
  );

  console.log("All tests passed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
