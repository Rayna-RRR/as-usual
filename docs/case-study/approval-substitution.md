# What If You Remove an Approval Instead?

[中文](approval-substitution.zh-CN.md) · [AS USUAL](../../README.md) · [Play](https://rayna-rrr.github.io/as-usual/?lang=en)

What happens if management adds another approval and you quietly remove one of your own?

I gave the player two explicit options. Accept the extra check, or object once and close the approvals desk for 24 minutes. I expected the decision to turn on how much work would accumulate during that shutdown. The local dial left a third option open.

## What changed at the desk?

At minute 120, a department with two local checks gets a third check from management. The base service time rises from four minutes to six. If a defect is caught, correction takes two more minutes. New files enter the machine every six minutes. That leaves little room for corrections or returning work.

Both types of approval take two minutes and count equally toward the chance of catching a defect. With two checks that chance is 84%. With three it is 93.6%. Dropping one local check restores both the old service time and the old detection probability. The executive stamp stays in place.

## The comparison

All operational data comes from the simulation. I used seeds 1978–2007 and every combination of nine meeting levels, eleven automation settings and five local approval counts. That gives 495 starting configurations per batch. Each ran for 480 minutes on five paths, for **74,250 shifts**.

| Path | Only change to the shift |
| --- | --- |
| A | Accept the new check |
| B | Object immediately at minute 120 |
| C | Accept and remove one available local check at minute 120, before dispatch |
| D | Run without intervention |
| C121 | Make the same local adjustment one minute later |

File complexity and random draws were paired by batch, file, pass and purpose. No other settings changed. Once a pass starts at Meetings, its rules stay locked through inspection.

## One starting configuration

Meeting level 1, automation 70%, two local checks. Each row averages 30 batches. Cycle time is the mean of each shift's mean time to delivery. Rework counts distinct files returned at least once, divided by 80.

| Path | Delivered | Reworked | Cycle, min | Passed |
| --- | ---: | ---: | ---: | ---: |
| A · Accept | 74.03 | 1.79% | 23.91 | 0/30 |
| B · Object | 78.23 | 3.29% | 16.79 | 6/30 |
| C · Remove one | 78.23 | 3.29% | 14.31 | 30/30 |
| D · No intervention | 78.23 | 3.29% | 14.31 | 30/30 |
| C121 · Delay | 78.23 | 3.21% | 14.32 | 30/30 |

Accepting caught enough errors to give the lowest rework share. It still missed the 16-minute target on average. Objection and substitution delivered the same number on average, but the shutdown left a difference of 2.47 minutes per delivered file. That difference measures elapsed time, not staff hours saved.

## Where the result holds

In all **11,880 eligible comparisons**, removing one local approval produced the same operating metrics and assessment as a shift without intervention. The script checks equality of the full statistics and evaluation objects. The physical stamps and event logs remain distinct.

Waiting one minute matched the control in only **6,730** of those pairs on the shorter list of exported outcomes. A pass dispatched in the meantime can carry the additional check all the way to inspection. A busy Meetings desk can also delay dispatch long enough for the change to take effect.

With zero local checks, there is nothing to remove. In those 2,970 pairs C equals A. An objection still lets the player get back to zero for future passes. The grid also contains **172 eligible pairs where A passed and C failed**, and 337 with the reverse result. The extra quality check can be worth the wait.

## Product decision

I kept substitution. A player who spots redundant work should be able to remove it. The distinction between who controls a stamp and what that stamp does is part of the game.

In an actual process review, I would first ask who can approve expenditure, who verifies the evidence and who owns the risk. Two signatures can represent different obligations. The equality here follows from one shared service rule and identical detection logic. It cannot establish that real checks are interchangeable.

## Reproduce

After `npm ci`, run `npm run strategy` from the project root. The [script](../../scripts/substitution.mjs) writes `cases.csv` and `summary.json` to `artifacts/reproduced/strategy/`. In the [published summary](../experiments/approval-substitution.json), look for `70-2-A` through `70-2-C121`, and `comparisons.positive.CA` for the paired pass counts. [Model details](../model.md).
