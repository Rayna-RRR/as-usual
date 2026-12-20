# AS USUAL

### Everything is working as intended.

You have eight hours to process eighty files.

Your predecessor has been reassigned to the Committee for Improving Efficiency.

You've been appointed to replace them.

**Same headcount. Same budget. Higher expectations.**

[Play the game](https://rayna-rrr.github.io/as-usual/?lang=en) · [中文](README.zh-CN.md) · [Read the case study](docs/case-study/approval-substitution.md)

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
