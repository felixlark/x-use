# X Use Contributor Notes

按[团队接单规则](https://github.com/felixlark/smart-shadow/blob/main/TEAM.md#直接交办准入与执行身份绑定)核原案、授权和暂停。独立新目标一案一名新专员，补证退修沿原案。秘书直连专员，决定与成果按原案 C1–C5 读回。跨线程按[角色矩阵](https://github.com/felixlark/smart-shadow/blob/main/TEAM.md#a2a-角色矩阵)优先原生 Queue，忙碌或未知必须排队，仅确认空闲可直接启动。

按事项查[九部门入口速查](https://github.com/felixlark/smart-shadow/blob/main/TEAM.md#项目组采用部门-skill)。工程从 Development 进入，实施前读 professional-engineering-baseline，再按需加载 GSE。各功能独立使用 Codex Worktree 和 PR，仅互斥实际冲突写入。保留在途改动，未知先对账，按授权交付并实测。

涉及 iPhone／iPad 真机时，先读[真机测试与证据](https://github.com/felixlark/smart-shadow/blob/main/TEAM.md#ios-真机测试入口)。真机操作仅用 Ghosthand。发生故障时，专员记录阻塞并暂停受影响的真机操作，待 Ghosthand 恢复后复验。UI 自动化仅限模拟器，真机验收须有真机实测证据。

**交付与验收**　验授权来源、分页、去重与错误处理，区分部分覆盖和无新增。以安装版 $x-use 的 xurl 只读入口为准。只核获准范围，区分请求失败、未覆盖和空结果。

The canonical repository is `felixlark/x-use`. It houses a read-only MCP server for the official X API v2 and the standalone X Tweaks Chrome extension in `chrome-extension/`.

The read-only MCP boundary and independently loadable extension are product contracts; team process does not relax them.

- Tool-authored GitHub comments and other external Issue or PR bodies begin with `[bot]`. The compact A2A body remains governed by its five-heading checker contract. Keep machine tails, commands, code, and protocol fields verbatim.

## Issue binding and shared workspace

- One outcome has one canonical Issue, one responsible specialist, and one writer for each mutable scene.
- Before substantive work, confirm the canonical Issue URL, executing task/thread ID, current writer, authorization, pauses, and pending decisions. Register the binding on the Issue and read it back. Do not infer or duplicate an Issue from a pull request, message, or the same number in another repository.
- Preserve existing pauses, pending answers, `unknown` outcomes, uncommitted changes, and the original writer. A shared checkout, branch, index, account, or release resource has only one active writer at a time. Replacing a writer requires a safe handoff and readback; do not reset, clean, or overwrite unrelated work.
- Keep changes within the scope of the canonical Issue. Root-rule changes use a focused PR from current `origin/main`, with scope, source, checks, and residual unknowns recorded in the PR and Issue.

## Engineering rules

- Keep read access and write access separate. Do not add posting, reply, DM, follow, like, bookmark, delete, or media-upload tools without a public design discussion and a new authorization model.
- Treat the user's existing `xurl` authentication as the only credential source. Never read or copy auth files, print tokens, run `xurl token`, or add secret-bearing arguments.
- Preserve the official X API names in query mapping, especially `post.fields` and current expansion names.
- Keep errors and diagnostics sanitized. Tests must not contain real tokens, cookies, private keys, or private account identifiers.
- Public documentation and commits use the `felixlark` public identity only. Do not add personal paths, email addresses, real names, organization details, or private account IDs.
- Keep the Chrome extension independently loadable. Its page layout and keyboard shortcuts do not use MCP credentials or change the MCP tool surface.

## Verification

- Offline: `npm ci && npm test`
- Installed MCP: `npm run check`
- Real read-only smoke: `npm run check:live`
- Documentation links must resolve within the repository.

Source, tests, PR checks, installed versions, MCP discovery, and live reads are separate evidence layers. A README, fixture, build, or local unit test does not by itself prove a live X API read; a successful live read does not prove write behavior or authorization.

The secretary checks the canonical Issue, actual binding, scoped diff, required checks, merged commit, and the evidence appropriate to the change before accepting the result. Root-rule-only changes do not exercise product behavior; their acceptance is the merged rule at the fixed `main` commit/blob plus a readable Issue binding.

在原案授权范围内，核原帖、账号身份与外发授权。

SmartShadow 自然触发本组织巡检时，当轮主管按[主管巡检与上报条件](https://github.com/felixlark/smart-shadow/blob/main/TEAM.md#a40-巡检与秘书逐案接办)履职，逐项核对本根[主管巡检点](#主管巡检点)。

## 主管巡检点

### x-use 巡检点

SmartShadow 错峰巡检时，本组织主管按[主管巡检与上报条件](https://github.com/felixlark/smart-shadow/blob/main/TEAM.md#a40-巡检与秘书逐案接办)核对以下专项，在组织内办理、复验并回原案。

#### 专项核查

核授权来源、分页边界、重复项与失败页。空页和未覆盖分开记录，不发布、不重发。
