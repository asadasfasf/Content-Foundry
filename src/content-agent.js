import { createModelClientFromEnv } from "./llm-client.js";

const PLATFORM_MAP = {
  "小红书": {
    style: "经验分享 + 清单式表达",
    format: "开头先抛出真实问题，中间用步骤和案例强化，结尾给出明确行动建议",
    cta: "引导读者收藏、评论或私信交流"
  },
  "公众号": {
    style: "信息密度高、逻辑清晰的长文表达",
    format: "用问题切入，逐步展开洞察、案例、方法论和总结",
    cta: "引导转发到团队群或关注后续系列内容"
  },
  "抖音": {
    style: "高节奏、强钩子的短视频表达",
    format: "前3秒抛钩子，中段拆观点，尾段强化反差和行动号召",
    cta: "引导点赞、关注、评论关键词"
  },
  "B站": {
    style: "有观点、有细节的讲解型表达",
    format: "先明确主题价值，再用案例和结构化观点支撑",
    cta: "引导一键三连和评论区讨论"
  },
  "LinkedIn": {
    style: "专业、简洁、偏行业洞察",
    format: "开头给结论，中间拆经验，结尾补充方法或问题",
    cta: "引导同行留言交流"
  }
};

const DEFAULT_PLATFORM = {
  style: "观点鲜明、信息清晰的内容表达",
  format: "先讲问题，再讲方法，最后给出可执行建议",
  cta: "引导目标用户进一步互动"
};

const DEFAULT_TONE = "专业但不过度生硬";

export async function generateContentWorkflow(rawInput) {
  const input = normalizeInput(rawInput);
  const client = createModelClientFromEnv();

  const strategy = buildStrategy(input);
  const article = await buildArticle(input, strategy, client);
  const distribution = await buildDistribution(input, strategy, article, client);
  const quality = buildQualityReview(input, strategy, article, distribution, client);

  return {
    meta: {
      generatedAt: new Date().toISOString(),
      provider: client.name,
      remoteEnabled: client.isRemote
    },
    intake: input,
    strategy,
    article,
    distribution,
    quality,
    trace: [
      {
        agent: "Strategist Agent",
        responsibility: "定义受众痛点、内容角度和传播结构",
        output: `${strategy.positioning}；核心支柱 ${strategy.contentPillars.join(" / ")}`
      },
      {
        agent: "Writer Agent",
        responsibility: "生成长文标题、提纲、正文和视觉建议",
        output: `${article.headline}；正文 ${article.body.length} 字`
      },
      {
        agent: "Repurpose Agent",
        responsibility: "生成多平台分发素材",
        output: `完成 ${distribution.channels.length} 个分发片段与一条短视频脚本`
      },
      {
        agent: "Critic Agent",
        responsibility: "做发布前评估与风险提醒",
        output: `综合评分 ${quality.score}/100，建议 ${quality.nextActions[0]}`
      }
    ]
  };
}

function normalizeInput(rawInput) {
  const input = {
    productName: String(rawInput?.productName || "").trim(),
    audience: String(rawInput?.audience || "").trim(),
    platform: String(rawInput?.platform || "").trim() || "公众号",
    tone: String(rawInput?.tone || "").trim() || DEFAULT_TONE,
    goal: String(rawInput?.goal || "").trim() || "提升品牌认知与线索转化",
    differentiators: String(rawInput?.differentiators || "").trim(),
    references: String(rawInput?.references || "").trim(),
    constraints: String(rawInput?.constraints || "").trim()
  };

  if (!input.productName) {
    throw new Error("productName is required");
  }

  if (!input.audience) {
    throw new Error("audience is required");
  }

  return input;
}

function buildStrategy(input) {
  const platformProfile = PLATFORM_MAP[input.platform] || DEFAULT_PLATFORM;
  const hooks = [
    `为什么 ${input.audience} 在做 ${input.goal} 时，总觉得内容很多却没有转化？`,
    `如果你只能用一套内容，把 ${input.productName} 讲清楚，你会先讲功能还是结果？`,
    `${input.productName} 最容易被忽略的，不是能力本身，而是它能替用户省下什么。`
  ];

  return {
    positioning: `${input.productName} 面向 ${input.audience}，主打“${input.goal}”场景，内容表达强调 ${platformProfile.style}。`,
    audiencePainPoints: [
      `${input.audience} 面对信息过载，难以快速判断产品是否值得投入。`,
      `内容常停留在功能介绍层，缺少贴近业务结果的场景化表达。`,
      `平台节奏快，用户注意力短，需要更强的开头钩子和明确收益点。`
    ],
    contentPillars: [
      "场景化痛点拆解",
      "结果导向的价值证明",
      "可复制的方法步骤"
    ],
    hooks,
    platformStrategy: platformProfile.format,
    callToAction: platformProfile.cta,
    researchChecklist: [
      "确认目标受众最常见的三个问题是否真实存在",
      "补充一到两个来自业务一线的使用情境",
      "准备一个能量化结果的案例或对比数字"
    ]
  };
}

async function buildArticle(input, strategy, client) {
  const localArticle = composeLocalArticle(input, strategy);

  if (!client.isRemote) {
    return localArticle;
  }

  const systemPrompt = [
    "你是一名中文内容策略与商业文案专家。",
    "请基于用户提供的信息，产出更自然、更有说服力的长文草稿。",
    "保持事实克制，不要编造具体客户名称或虚假数据。",
    "输出纯文本，不要加 Markdown 标题符号。"
  ].join(" ");

  const userPrompt = [
    `产品/项目：${input.productName}`,
    `目标受众：${input.audience}`,
    `平台：${input.platform}`,
    `语气：${input.tone}`,
    `目标：${input.goal}`,
    `差异化卖点：${input.differentiators || "未提供"}`,
    `参考资料：${input.references || "未提供"}`,
    `写作约束：${input.constraints || "未提供"}`,
    `内容定位：${strategy.positioning}`,
    "请输出：",
    "1. 一个强钩子标题",
    "2. 一段导语",
    "3. 一篇 700-1000 字中文正文",
    "4. 3 个 SEO 关键词",
    "5. 3 个配图/镜头建议",
    "格式：使用 '标题：'、'导语：'、'正文：'、'关键词：'、'配图：' 作为段首。"
  ].join("\n");

  try {
    const generated = await client.generate({
      systemPrompt,
      userPrompt,
      temperature: 0.9
    });

    const parsed = parseRemoteArticle(generated);
    if (parsed) {
      return parsed;
    }
  } catch (error) {
    localArticle.remoteWarning = error.message;
  }

  return localArticle;
}

function composeLocalArticle(input, strategy) {
  const headline = `给 ${input.audience} 的一份内容增长说明书：${input.productName} 不只是工具，而是更高效的结果路径`;
  const lead = [
    `很多团队在做 ${input.goal} 时，并不缺内容，而是缺一套能把价值讲清楚的表达方式。`,
    `如果用户看完内容仍然不知道 ${input.productName} 和自己有什么关系，传播再多也很难形成有效转化。`
  ].join("");

  const outline = [
    "先定义用户最真实的业务问题，而不是急着堆功能点",
    "把产品能力翻译成场景收益，让用户快速看到使用结果",
    "用一个清晰的行动路径，降低第一次尝试的心理门槛"
  ];

  const body = [
    `面向 ${input.audience} 做内容时，最常见的问题不是不会写，而是写出来的东西太像“说明书”。团队往往会先罗列功能、参数和模块，觉得信息足够全面，结果用户却没有留下来。原因很简单：用户最关心的从来不是你有什么，而是这些能力能不能真正帮他解决问题。`,
    `所以，${input.productName} 的第一层内容不应该从“功能列表”开始，而应该从受众最迫切的场景切入。比如，当 ${input.audience} 正在面对 ${input.goal} 压力时，他最需要的是一条更短、更确定的结果路径。内容要先把这个路径讲出来，再说明产品如何缩短试错时间、减少重复工作、提升判断效率。`,
    `第二层内容要把抽象价值变成具体收益。单纯说“效率更高”“质量更好”已经不够了，最好直接拆成可感知的变化：以前要花一整天完成的内容策划，现在可以先用 Agent 生成主题框架和信息结构；以前需要多人来回对齐的文案方向，现在可以在统一提示词和审核规则下快速收敛。这样，用户才会把产品能力和业务结果自然对应起来。`,
    `第三层内容要把可信度建立起来。这里不一定非要有大型客户案例，也可以用真实流程来增强说服力：从输入目标受众、平台和目标，到生成选题、长文、分发文案，再到发布前自检，整个过程越清楚，用户越容易相信这不是“空泛的 AI 概念”，而是一套能落地的生产机制。`,
    `最后，内容要给用户留下一个立即行动的理由。与其结尾泛泛地说“欢迎了解”，不如直接邀请他拿自己的业务场景试一次，把内容生产链路跑通。对 ${input.audience} 来说，真正有吸引力的不是技术本身，而是用更短时间获得更稳定产出的确定性。${input.productName} 的价值，也正体现在这里。`
  ].join("\n\n");

  const visualIdeas = [
    "用一张漏斗图展示“选题 -> 草稿 -> 分发 -> 复盘”的自动化流程",
    "用对比卡片展示人工内容生产与 Agent 工作流的时间差异",
    "用步骤式截图说明输入配置后生成结果的完整过程"
  ];

  return {
    headline,
    lead,
    outline,
    body,
    seoKeywords: [
      `${input.productName}`,
      "Content Foundry",
      `${input.goal}`
    ],
    visualIdeas
  };
}

function parseRemoteArticle(text) {
  if (!text) {
    return null;
  }

  const headline = pickSection(text, "标题");
  const lead = pickSection(text, "导语");
  const body = pickSection(text, "正文");
  const keywords = splitLineList(pickSection(text, "关键词"));
  const visualIdeas = splitLineList(pickSection(text, "配图"));

  if (!headline || !lead || !body) {
    return null;
  }

  return {
    headline,
    lead,
    outline: extractOutline(body),
    body,
    seoKeywords: keywords.slice(0, 3),
    visualIdeas: visualIdeas.slice(0, 3)
  };
}

async function buildDistribution(input, strategy, article, client) {
  const localDistribution = composeDistribution(input, strategy, article);

  if (!client.isRemote) {
    return localDistribution;
  }

  const systemPrompt = [
    "你是一名中文新媒体分发编辑。",
    "请把一篇长文拆解成不同渠道可直接使用的短内容。",
    "输出纯文本，不要使用 Markdown 表格。"
  ].join(" ");

  const userPrompt = [
    `平台：${input.platform}`,
    `目标受众：${input.audience}`,
    `语气：${input.tone}`,
    `标题：${article.headline}`,
    `导语：${article.lead}`,
    `正文摘要：${article.body.slice(0, 450)}`,
    "请输出：",
    "1. 一条 120-180 字的平台短贴文",
    "2. 一条 45-70 秒短视频口播脚本",
    "3. 5 个 hashtag",
    "格式使用 '短贴文：'、'口播：'、'话题：' 作为段首。"
  ].join("\n");

  try {
    const generated = await client.generate({
      systemPrompt,
      userPrompt,
      temperature: 0.85
    });

    const parsed = parseRemoteDistribution(generated);
    if (parsed) {
      return parsed;
    }
  } catch (error) {
    localDistribution.remoteWarning = error.message;
  }

  return localDistribution;
}

function composeDistribution(input, strategy, article) {
  const teaser = `不是内容不够，而是内容没有把结果讲清楚。围绕 ${input.productName}，我们把“场景痛点、价值证明、行动路径”拆成一条完整内容链，让 ${input.audience} 在更短时间看懂为什么值得尝试。`;
  const shortVideoScript = [
    "开头：你是不是也发现，很多内容看起来很努力，但就是不转化？",
    `中段：问题往往不在产量，而在没有把 ${input.productName} 和用户结果直接连起来。`,
    `中段：真正有效的表达，要先讲 ${input.audience} 正在经历什么，再讲产品怎样缩短试错路径。`,
    `结尾：如果你也在做 ${input.goal}，先别急着堆功能，把内容逻辑改成“问题、结果、行动”，效果会完全不同。`
  ].join("\n");

  return {
    channels: [
      {
        name: input.platform,
        copy: teaser
      },
      {
        name: "朋友圈/社群",
        copy: `最近在梳理 ${input.productName} 的内容表达，发现用户真正买单的不是功能堆叠，而是更确定的结果路径。把内容框架改掉之后，沟通效率会高很多。`
      },
      {
        name: "邮件/私信触达",
        copy: `整理了一套适合 ${input.audience} 的内容生产思路，重点不是多写，而是先把场景、收益和行动建议讲透。如果你在推进 ${input.goal}，这套结构可以直接复用。`
      }
    ],
    shortVideoScript,
    hashtags: buildHashtags(input, article),
    publishChecklist: [
      "标题是否在前两行就交代了结果价值",
      "正文是否至少出现一个具体业务场景",
      "结尾是否有清晰的互动或转化动作"
    ]
  };
}

function parseRemoteDistribution(text) {
  if (!text) {
    return null;
  }

  const shortPost = pickSection(text, "短贴文");
  const script = pickSection(text, "口播");
  const hashtags = splitLineList(pickSection(text, "话题"));

  if (!shortPost || !script) {
    return null;
  }

  return {
    channels: [
      { name: "主平台短贴文", copy: shortPost }
    ],
    shortVideoScript: script,
    hashtags: hashtags.slice(0, 5),
    publishChecklist: [
      "确认短贴文首句是否足够有钩子",
      "确认口播脚本前 3 秒是否能成立",
      "确认话题标签和受众搜索习惯相关"
    ]
  };
}

function buildQualityReview(input, strategy, article, distribution) {
  const score = calculateScore(input, article, distribution);
  const risks = [];

  if (!input.differentiators) {
    risks.push("缺少明确差异化卖点，内容容易与竞品表达趋同。");
  }

  if (!input.references) {
    risks.push("暂无案例或数据参考，发布前最好补充一条可验证事实。");
  }

  if (!input.constraints) {
    risks.push("未设置品牌语气或合规限制，正式发布前建议再做人工审核。");
  }

  return {
    score,
    strengths: [
      "用户问题、产品价值和行动建议已经形成闭环。",
      "长文与分发内容保持同一叙事核心，适合批量复用。",
      "平台策略和 CTA 明确，方便直接进入发布环节。"
    ],
    risks,
    nextActions: [
      "补一条真实案例或量化结果，增强说服力。",
      "把正文中的核心观点裁成 3 张图卡或 1 条短视频脚本。",
      "上线后跟踪收藏率、完读率和私信转化，反哺下一轮选题。"
    ]
  };
}

function calculateScore(input, article, distribution) {
  let score = 72;

  if (input.differentiators) {
    score += 8;
  }

  if (input.references) {
    score += 6;
  }

  if (article.body.length > 650) {
    score += 5;
  }

  if (distribution.hashtags.length >= 4) {
    score += 4;
  }

  return Math.min(score, 95);
}

function buildHashtags(input, article) {
  return [
    `#${sanitizeTag(input.productName)}`,
    "#AI内容生产",
    `#${sanitizeTag(input.platform)}运营`,
    `#${sanitizeTag(input.goal)}`,
    "#内容增长"
  ];
}

function sanitizeTag(value) {
  return String(value).replace(/\s+/g, "");
}

function pickSection(text, label) {
  const pattern = new RegExp(`${label}：([\\s\\S]*?)(?=\\n(?:标题|导语|正文|关键词|配图|短贴文|口播|话题)：|$)`, "m");
  const match = text.match(pattern);
  return match?.[1]?.trim() || "";
}

function splitLineList(text) {
  return String(text || "")
    .split(/\n|、|,|，/)
    .map((item) => item.replace(/^[-*]\s*/, "").trim())
    .filter(Boolean);
}

function extractOutline(body) {
  return body
    .split(/\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map((paragraph) => paragraph.slice(0, 28));
}
