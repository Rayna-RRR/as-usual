# AS USUAL · Simulation model / 模拟口径

[English overview](../README.md) · [中文介绍](../README.zh-CN.md) · [Parameters](../model.json) · [Service functions](../src/model/service.ts) · [Engine](../src/model/engine.ts)

Game 1.0.0 retains model 0.2.0. All operational data comes from the simulation.

## One pass / 一轮处理

One file arrives every six minutes from minute 0 through 474. Each of four FIFO stations has one server. File ID breaks simultaneous arrival ties. A pass locks its inputs at the start of coordination. A return starts a new pass on the same file.

八十份公文依次到达。四个工位各一次处理一件，同分钟排队按公文编号排序。会议开始时锁定本轮参数，返工回流后重新取值。

Let `m` be meeting intensity (0–8), `a` automation as a fraction (0–1), `c` the complex-file flag (35% probability) and `n` the total checks (0–5). Times are in simulated minutes.

| Service / 工位 | Duration / 耗时 | Rule / 规则 |
| --- | --- | --- |
| Meetings 会议 | `1 + 2m` | Omission probability `(0.16 + 0.25c)/(1 + 2m)` |
| Automation 自动化 | `max(1, ceil((7 + 4c)(1 − 0.75a)))` | Processing error probability `0.025 + 0.02(1 − a) + 0.46ca³` |
| Approvals 审批 | `2n` plus 2 if corrected | Either defect can trigger correction with probability `1 − 0.4ⁿ`. Zero checks bypass this desk. |
| Inspection 质检 | 1 | Deliver if clean. Otherwise return in 2 minutes, or scrap on a third failure. |

会议强度 m 取 0 到 8，自动化 a 用小数表示。复杂件 c 为 1，出现概率 35%。n 为本地与上级审批总道数。任一缺陷被纠正时加两分钟，总审批为零时旁路。质检未过回流两分钟，第三次失败报废。

## Timing and measures / 时序与指标

Credit the elapsed minute, apply any intervention at 120, process commands in sequence, complete services, return files, admit arrivals and dispatch. At minute 480 finish the elapsed work and stop before new dispatch. A veto suspends the approvals server for 24 minutes, preserving remaining work and previously locked checks. Waiting includes interrupted service during shutdown.

第 120 分钟先计入上一分钟的工作，再处理上级事件及玩家选择，之后才结转完成件、回流、接件和派工。否决停机时保留剩余工作，停机等待计入审批等待。第 480 分钟结转后不再派工。

Reworked share counts unique returned files over arrivals. Mean cycle measures arrival to delivery over delivered files only. No deliveries means no valid mean. The desk with most cumulative waiting is an observation, insufficient to identify a cause on its own.

返工占比分母是已到达件数，分子是至少返工一次的公文数。平均办结时间只计已交付件，无交付不能达标。累计等待最多的工位只能提示排查方向。

## Replay / 重放

A draw is keyed by seed, ID, pass and purpose. [What-if](../src/model/neighbors.ts) offsets the entire recorded history of one dial by one step, clamps at its bounds and skips ineffective changes. Up to six trials keep file batch, timings and veto fixed. Rank by win, targets met, deliveries, lower reworked share and shorter mean. This is a local comparison, with no global optimum claim.

抽样按种子、编号、轮次和用途分别进行。复盘将单个旋钮的整条设置记录平移一档，越界截断，跳过无效变化。最多六个方案保留批次、操作时点与否决。按通关、达标数、交付量、低返工占比和短平均周期排序。局部比较不能证明全局最优。
