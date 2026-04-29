const form = document.querySelector("#content-form");
const demoButton = document.querySelector("#demo-btn");
const submitButton = document.querySelector("#submit-btn");
const resultsNode = document.querySelector("#results");
const statusText = document.querySelector("#status-text");
const template = document.querySelector("#result-template");

const demoPayload = {
  productName: "Content Foundry",
  audience: "中小团队市场负责人",
  platform: "公众号",
  tone: "专业、克制、有方法感",
  goal: "提升品牌认知并沉淀销售线索",
  differentiators: "比单点 AI 文案工具更完整，覆盖策略、长文、分发和复盘全流程",
  references: "已有十余次内部试运行，内容准备时间平均缩短约 60%",
  constraints: "避免绝对化承诺，保持商业表达真实可信"
};

demoButton.addEventListener("click", () => {
  for (const [key, value] of Object.entries(demoPayload)) {
    const field = form.elements.namedItem(key);
    if (field) {
      field.value = value;
    }
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setLoadingState(true);

  try {
    const payload = Object.fromEntries(new FormData(form).entries());
    const response = await fetch("/api/generate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || "生成失败");
    }

    renderResult(result);
    statusText.textContent = "已完成一次内容链生成，可继续修改输入重复迭代。";
  } catch (error) {
    statusText.textContent = error.message;
    resultsNode.className = "results empty";
    resultsNode.innerHTML = `
      <div class="empty-state">
        <h3>生成失败</h3>
        <p>${escapeHtml(error.message)}</p>
      </div>
    `;
  } finally {
    setLoadingState(false);
  }
});

function setLoadingState(loading) {
  submitButton.disabled = loading;
  submitButton.textContent = loading ? "生成中..." : "生成内容工作流";
  statusText.textContent = loading ? "Strategist / Writer / Repurpose / Critic 正在协同生成..." : statusText.textContent;
}

function renderResult(result) {
  const fragment = template.content.cloneNode(true);
  const root = fragment.querySelector(".result-stack");

  root.querySelector('[data-field="provider"]').textContent = result.meta.provider;
  root.querySelector('[data-field="score"]').textContent = `${result.quality.score}/100`;
  root.querySelector('[data-field="generatedAt"]').textContent = new Date(result.meta.generatedAt).toLocaleString("zh-CN");
  root.querySelector('[data-field="positioning"]').textContent = result.strategy.positioning;
  root.querySelector('[data-field="headline"]').textContent = result.article.headline;
  root.querySelector('[data-field="lead"]').textContent = result.article.lead;
  root.querySelector('[data-field="body"]').textContent = result.article.body;
  root.querySelector('[data-field="shortVideoScript"]').textContent = result.distribution.shortVideoScript;

  populateList(root.querySelector('[data-list="pillars"]'), result.strategy.contentPillars);
  populateList(root.querySelector('[data-list="painPoints"]'), result.strategy.audiencePainPoints);
  populateList(root.querySelector('[data-list="hooks"]'), result.strategy.hooks);
  populateList(root.querySelector('[data-list="outline"]'), result.article.outline);
  populateList(root.querySelector('[data-list="publishChecklist"]'), result.distribution.publishChecklist);
  populateList(root.querySelector('[data-list="strengths"]'), result.quality.strengths, "优势：");
  populateList(root.querySelector('[data-list="risks"]'), result.quality.risks, "风险：");
  populateList(root.querySelector('[data-list="nextActions"]'), result.quality.nextActions, "建议：");
  populateChannels(root.querySelector('[data-list="channels"]'), result.distribution.channels, result.distribution.hashtags);
  populateTrace(root.querySelector('[data-list="trace"]'), result.trace);

  resultsNode.className = "results";
  resultsNode.innerHTML = "";
  resultsNode.appendChild(fragment);
}

function populateList(node, items, prefix = "") {
  node.innerHTML = "";
  for (const item of items) {
    const li = document.createElement("li");
    li.textContent = prefix ? `${prefix} ${item}` : item;
    node.appendChild(li);
  }
}

function populateChannels(node, channels, hashtags) {
  node.innerHTML = "";

  for (const channel of channels) {
    const block = document.createElement("div");
    block.className = "channel-block";
    block.innerHTML = `
      <p class="channel-name">${escapeHtml(channel.name)}</p>
      <p>${escapeHtml(channel.copy)}</p>
    `;
    node.appendChild(block);
  }

  const tags = document.createElement("div");
  tags.className = "channel-block";
  tags.innerHTML = `
    <p class="channel-name">Hashtags</p>
    <p>${hashtags.map(escapeHtml).join(" ")}</p>
  `;
  node.appendChild(tags);
}

function populateTrace(node, trace) {
  node.innerHTML = "";

  for (const item of trace) {
    const block = document.createElement("div");
    block.className = "trace-item";
    block.innerHTML = `
      <p class="trace-name">${escapeHtml(item.agent)}</p>
      <p>${escapeHtml(item.responsibility)}</p>
      <p>${escapeHtml(item.output)}</p>
    `;
    node.appendChild(block);
  }
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
