# AS USUAL

**English** · [**简体中文 · 一切如常**](#一切如常) · [中文试玩](https://rayna-rrr.github.io/as-usual/?lang=zh)

### Everything is working as intended.

You have eight hours to process eighty files.

Your predecessor has been reassigned to the Committee for Improving Efficiency.

You've been appointed to replace them.

**Same headcount. Same budget. Higher expectations.**

[Play the game](https://rayna-rrr.github.io/as-usual/?lang=en) · [Read the case study](docs/case-study/approval-substitution.md)

A bilingual simulation game about meetings, automation, approvals, and the remarkable amount of work it takes to get any work done.

![The machine at work with 422 minutes left in the shift](docs/images/machine-en.jpg)

## How to play

Try the controls in calibration or clock in straight away. The clock waits for you. Eight simulated hours take two minutes of running time, plus pauses and the time you spend reading notices.

To pass, **deliver at least 78 files**, keep the **share sent back for rework at or below 10%** and keep **mean delivery time at or below 16 minutes**. All three have to hold at the end of the shift.

Turn a dial by dragging or use the arrow keys. A new setting applies when a file starts its next pass at Meetings. Work already in progress keeps its instructions.

## What happens inside the machine?

| Station | What to watch |
| --- | --- |
| Meetings | More coordination reduces omissions. Every file also spends longer here. |
| Automation | Faster processing frees the arm sooner. At high settings complex files are more likely to pick up errors. |
| Approvals | Extra checks catch more defects. Each adds two minutes on the same desk, so the queue can grow. |
| Inspection | A file with an unresolved defect returns through the pipe. After two returns, a further failure means scrap. |

Select a file to pause and read its history. Select a station to see arrivals, service time and waiting. Here the approvals desk takes eight minutes per file before corrections. A new file enters the machine every six minutes. The desk itself saw six arrivals in the last half hour, including work from upstream.

![Approvals inspection showing three files waiting](docs/images/queue-en.jpg)

The counter counts every return. The target counts each affected file once. Recent delivery time shows the last five deliveries or fewer if you're just getting started. Only the whole-shift average counts toward your result.

After the shift, open **What if?** to test nearby settings on the same batch. Compare the trade-offs, export the audit receipt as a PNG and retry the same files or request a fresh batch. Ending early gives an interim report only.

## One result I didn't expect

I kept a way to remove redundant work. Across 11,880 eligible comparisons, a change to one dial reproduced the operating results of an undisturbed shift. Timing mattered.

<details>
<summary>After your first shift · Management, endings and the experiment</summary>

At minute 120, management installs a fifth stamp. Select it to inspect your authority. You can object once at the cost of a 24-minute shutdown of the approvals desk. If a local check already exists, removing one before dispatch can also offset the new check.

[Replay the intervention in isolation](https://rayna-rrr.github.io/as-usual/?preview=executive&lang=en) · [What If You Remove an Approval Instead?](docs/case-study/approval-substitution.md)

Passing earns The Silent Reformer. A missed volume or time target with the most waiting at approvals or meetings can earn The Rubber Stamp or The Meeting Enthusiast. The remaining outcomes distinguish quality problems from unfinished work.

</details>

## How the simulation works

All operational data comes from the simulation. Eighty files arrive six minutes apart. Each station serves one file at a time. A deterministic draw uses the batch seed, file, pass and purpose. Replaying the same decisions on the same batch reproduces the shift. Changing a decision can change the queues, even for files you never touched.

[Model and assumptions](docs/model.md) · [Architecture and design decisions](docs/architecture.md)

## Running it locally

Use Node.js 22.20.0 and npm. From the repository root run

```sh
npm ci
npm run dev
```

Open the address Vite prints, usually [localhost:5173](http://localhost:5173/). For a production preview run `npm run build` then `npm run preview`. The static build in `dist/` uses relative paths. Serve it over HTTP at the root or in a subdirectory. The Pages workflow tests both mounts before deploying from `main`.

## Tests and reproducibility

Build first. The browser tests use Google Chrome by default. On a machine without Chrome, run `npx playwright install --with-deps chromium` and set `PW_BUNDLED=1` in the test environment.

```sh
npm run build
npm test
npx playwright install firefox webkit
npm run verify:rc
npm run strategy
npm run experiments
npm run review
```

The last three commands write the substitution experiment, parameter sweeps and What-if examples under `artifacts/reproduced/`. Compare the strategy summary with the [published results](docs/experiments/approval-substitution.json). The [model tests](tests/model.test.mjs) also run independently with `npm run test:model`.

## Credits

Created by Rayna Ren.<br>
Developed with assistance from Codex.

STANDARD WORKS™ is the fictional manufacturer of MODEL NO. 001. The date on the plate, 1978, is the year the machine was made in the game.

---

# 一切如常

[English](#as-usual) · [单独打开中文版](README.zh-CN.md)

### AS USUAL

你有八小时，处理八十份公文。

上一任主管因未能提高工作效率，已被调往效率研究委员会。

现在，轮到你了。

**人手不变。预算不变。要求提高。**

[开始上班](https://rayna-rrr.github.io/as-usual/?lang=zh) · [查看分析案例](docs/case-study/approval-substitution.zh-CN.md)

一款关于会议、自动化和审批的双语模拟经营游戏。

为了让工作顺利开展，我们究竟需要做多少额外的工作？

![班次剩余 422 分钟，公文正在四个工位之间流转](docs/images/machine-zh.jpg)

## 上岗须知

可以先试机。三个旋钮随便拧，选好的设置会带进正式班次。点上班才开始计时，八小时相当于两分钟实际运行时间，暂停和阅读通知另算。

交班时要同时做到三件事。

- 至少交付 **78 份**公文。
- 返工过的公文占比不超过 **10%**。
- 全班已交付公文平均在 **16 分钟**内办结。

拖动旋钮或聚焦后按方向键。每份公文到会议工位开始新一轮处理时，才会采用当时的设置。已经开过会的公文继续按原方案走。

## 机器里发生了什么？

| 工位 | 要留意的代价 |
| --- | --- |
| 会议 | 多沟通能减少遗漏，但每份公文都得多开一会儿。 |
| 自动化 | 处理速度提高，自动化程度过高时复杂件更容易出错。 |
| 审批 | 多查一道，多一次拦下错误的机会。几枚章共用一个工位，每道基础耗时两分钟。 |
| 质检 | 仍有缺陷就送回去重办。已经返工两次再出错，公文报废。 |

点公文筒看履历，点工位看检修单。下图中，每份公文光审批就要八分钟，机器每六分钟收到一份新公文。要判断眼前的队伍怎么排起来，还得看审批台实际收到了多少件。过去半小时，这里来了六件。

![审批检修单显示三份公文排队，纠错另占工时](docs/images/queue-zh.jpg)

机械计数器每返工一次就记一次，绩效只算有多少份公文返过工。最近五件的办结时间能帮你判断调整后的变化，没凑够五件就看已有样本。交班看全班平均值。

完整交班后，展开「如果当时……」，让同一批公文按相邻设置再跑一遍。可以导出 PNG 审计小票，拿原班公文重试，也可以换一批。提前交班只出阶段报告。

## 一个意料之外的结果

在符合条件的 11,880 组对照里，及时拧一下旋钮，就能让经营指标和整班没人来打扰时完全一致。我决定把这个办法留给玩家。

<details>
<summary>建议先玩一班再展开 · 管理层、结局与对照实验</summary>

第 120 分钟，管理层装上第五枚章。点它可以查权限。你能提出一次异议，代价是审批台停机 24 分钟。如果本来就有本地审批，在派工前减掉一道也能抵消加签。

[独立回放管理层介入](https://rayna-rrr.github.io/as-usual/?preview=executive&lang=zh) · [如果少一道审批呢？](docs/case-study/approval-substitution.zh-CN.md)

三项全过，你是「沉默的改革者」。交付或时间没达标时，如果累计等待最多的是审批或会议，可能获评「盖章机器」或「会议爱好者」。其余结局会区分质量问题与积压。

</details>

## 模拟是如何运行的？

所有经营数据均由模拟模型生成。八十份公文每六分钟到一份，各工位一次接待一件。批次种子、公文编号、处理轮次和抽样用途共同决定抽样结果。同一批次按同样的时间和顺序操作，结果可复现。换个做法，后面一整条队伍都可能跟着变。

[模型、指标与边界](docs/model.md) · [技术结构与产品取舍](docs/architecture.md)

## 本地运行

使用 Node.js 22.20.0 和 npm，在项目根目录执行

```sh
npm ci
npm run dev
```

打开 Vite 打印的地址，通常为 [localhost:5173](http://localhost:5173/)。先运行 `npm run build` 再运行 `npm run preview` 可预览生产版本。将 `dist/` 内容放在 HTTP 静态服务的根目录或子目录即可使用。Pages 工作流在发布 `main` 前会检查两种路径。

## 测试与实验复现

浏览器测试默认使用 Google Chrome。没有 Chrome 时，先执行 `npx playwright install --with-deps chromium`，再为测试环境设置 `PW_BUNDLED=1`。

```sh
npm run build
npm test
npx playwright install firefox webkit
npm run verify:rc
npm run strategy
npm run experiments
npm run review
```

最后三条命令依次生成审批替代实验、参数扫描和相邻策略复盘样例，输出位于 `artifacts/reproduced/`。可将替代实验汇总与[公开结果](docs/experiments/approval-substitution.json)核对。单独运行[模型测试](tests/model.test.mjs)使用 `npm run test:model`。

## 关于项目

创作与产品设计：Rayna Ren<br>
开发辅助：Codex

STANDARD WORKS™ 是游戏中虚构的设备制造商。MODEL NO. 001 是设备型号，铭牌上的 1978 是这台机器的出厂年份。

一切均按设计运行。
