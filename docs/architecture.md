# AS USUAL · Architecture and decisions / 技术结构与取舍

[English](../README.md) · [中文](../README.zh-CN.md) · [Model](model.md)

- [Engine](../src/model/engine.ts) advances one simulated minute at a time. [Shift](../src/controller/shift.ts) translates elapsed running time into steps. Pauses, inspection and independent previews cannot advance the shift. 模拟时钟独立于渲染帧率，查阅履历或独立回放时不消耗班次时间。
- [View](../src/view) draws the machine with SVG and CSS. Visible files refer to real task IDs during play. [Audio](../src/audio) synthesizes mechanical sounds locally after a user gesture. 机械动作只读取任务状态，程序合成音效遵循用户的静音设置。
- [Copy](../copy.json) and [translation](../src/i18n/index.ts) supply both languages. The game name belongs on documents. The fictional maker belongs on the plate. 文书署游戏名，铭牌署设备制造商。
- [Approval substitution](case-study/approval-substitution.md) remains available because the rules give both checks identical duties. [审批替代](case-study/approval-substitution.zh-CN.md)保留玩家重新组织流程的选择。
- [Personal bests](../src/model/outcome.ts) keep their original storage keys per model, seed and targets. Browser storage is scoped to an origin. Scores do not travel from localhost to Pages. 同源旧存档继续可读，语言和开场状态保存在会话内。无账户或远程同步。
- [Canvas receipts](../src/view/export.ts) use installed fonts. Chinese text requires CJK coverage. No remote fonts, telemetry or runtime API. 中文显示依赖设备字库，导出在本地完成。

## Publishing / 静态发布

The [workflow](../.github/workflows/deploy.yml) runs the production build and browser tests, then passes only `dist/` to Pages. Select GitHub Actions as the Pages source. A push to `main` or manual dispatch starts a run. Relative asset URLs also allow serving the extracted release ZIP from any directory with an HTTP server.

Pages 发布源选 GitHub Actions。推送至主分支或手动运行工作流即可更新。通用 ZIP 解压后用静态 HTTP 服务提供文件，例如在解压目录执行 `python3 -m http.server 8000`。直接双击 HTML 可能被浏览器的模块安全策略拦截。

[Vite static deployment](https://vite.dev/guide/static-deploy.html) · [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)
