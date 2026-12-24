
## 岗位分工

- **主管** 每轮在新会话中核对本仓看板、原案进展、待决事项和验收证据。核原帖、账号身份与外发授权。 简报标明变化、风险和原案链接。保留暂停与原承办人，历史会话仅供查证。
- **专员** 在原案授权范围办理具体任务，核实交付结果，记录证据、未验项和阻塞。共享现场由一人写入。

> 团队共用制度唯一正本：[Cabinet/TEAM.md](https://github.com/smart-shadow/Cabinet/blob/main/TEAM.md)。本文件保留本项目专属职责、授权和交付边界。

**交付与验收**　验授权来源、分页、去重与错误处理，区分部分覆盖和无新增。以安装版 $x-use 的 xurl 只读入口为准。只核获准范围，区分请求失败、未覆盖和空结果。

主管说明目标、交付物、验收场景、授权边界和原承办人，复用仍有效的证据。专员自主选择方法，遇到失败先查因、修正并复验，回报实测结果和未验项。主管对照原需求验收，只退回有具体影响的问题。保留原写入权和暂停状态。

# X Use Contributor Notes

The canonical repository is `felixlark/x-use`. It houses a read-only MCP server for the official X API v2 and the standalone X Tweaks Chrome extension in `chrome-extension/`.

The read-only MCP boundary and independently loadable extension are product contracts; team process does not relax them.

## Team roles and governance

- **Supervisor** (`主管｜x-use`) owns project scope, Issue triage, assignment, dependencies, release coordination, and routine acceptance. The user retains final acceptance where explicitly requested.
- **Specialist** (`专员 #<Issue ID>｜<事项>`) implements the authorized work, performs proportionate verification, and writes evidence back to the canonical Issue.
- Use the team policy in [Cabinet/TEAM.md](https://github.com/smart-shadow/Cabinet/blob/main/TEAM.md) as the shared governance source. This file owns only X Use project-specific responsibilities, authorization, and delivery boundaries.
- Read back the actual task/thread ID, working root, model, provider, effort, and permissions from the formal runtime before work. A title or message does not grant authority or prove that a role is active.

## Department Skill routing

- Supervisors assigning work and specialists accepting work directly use the same entry: select by the matter from Cabinet's [ten-department quick reference](https://github.com/smart-shadow/Cabinet/blob/main/data/department-skill-catalog.md#十部门入口速查). Use the department entry Skill needed for the task; this project does not copy or maintain a local department or leaf-Skill catalog.
- Engineering work starts with `Development`. Before implementation, follow its instruction to load `professional-engineering-baseline`, then select any additional leaf Skill by the impact surface.
- Research, publication, and other professional work use the corresponding entry Skill when it applies.
- Department Skills provide method, boundaries, and checks only. They do not change role, authorization, approval, writer, publishing, device, or acceptance boundaries. Work that another department must handle goes through the target canonical Issue.

## Decision handling

- When the canonical Issue needs a user choice about business direction, authorization, scope, acceptance, rework, continuation, or pause, put the question and recommendation in that Issue's 「建议与选项」 section. When multiple executable choices exist, place the recommended option first as `A（推荐）`, then list the others as `B` and `C`. State each choice's effect and the next action after selection, and add clickable Markdown checkboxes plus `确认以上选择`. Record `decision_key`, `fact_revision`, and `return_to`. The user confirms by checking the Issue controls or replying directly on that Issue.
- Supervisors and specialists do not use Codex Ask cards, `request_user_input*`, or free-text choices in a project task to decide these matters. Only a user-only identity challenge or a platform-forced operation that cannot be completed in the Issue may use host interaction, with the reason and evidence recorded.
- Do not repeat the same unanswered `decision_key` and `fact_revision`. Apply an actual response once, record it on the Issue, and continue the affected branch. An acknowledged, delivered, or timed-out request is not an answer.
- Migrate an unanswered legacy decision once into its canonical Issue using the current facts and complete A/B/C controls. Preserve already answered decisions and continue from the recorded choice. A fact request stays on the Issue but requires no A/B/C when no choice exists.

## Supervisor handoff and A2A routing

- Route every permitted A2A message by the receiver's current role and read back its real host, thread ID, status, pause, authorization, and writer first. Use Codex Queue without `--resume` for a supervisor recipient, and use the host's official direct-delivery entry (`send_message_to_thread`, Steer, or Send now) for this project's bound specialist. Direct delivery may interrupt the specialist. Do not put a specialist on Queue.
- A cross-organization formal assignment goes only to the target organization's supervisor through Queue. Do not send it directly to that organization's specialist. After the target supervisor binds its own specialist, that supervisor handles all specialist delivery.
- Todo and first dispatch: write the target, authorization, deliverable, acceptance, owner, writer, pauses, and next action to the canonical Issue and read it back. Then direct-deliver the same requirements to the bound x-use specialist and read back the delivery result. Do not move to In progress until a later event proves actual startup.
- Continuation and progress: for the same Issue and same outcome, deduplicate and verify the latest state, append the next action and acceptance requirement to the canonical Issue, read it back, then direct-deliver to the same bound specialist and read back the delivery result.
- Closure and closeout: write the closeout or safety-stop requirement to the canonical Issue and read it back, then direct-deliver it to the same bound specialist and read back the delivery result. Actual closeout, Issue closure, worktree recovery, and archive state remain pending until later event evidence arrives.
- Every supervisor-to-specialist A2A includes the canonical Issue URL and restates the same-version target, deliverable, acceptance requirement, authorization boundary, and return requirement. If the Issue or A2A side is missing, fails readback, or conflicts, do not call it a completed assignment.
- After a specialist completes a round, forms a fixed candidate, hits a blocker requiring supervisor review, or needs a supervisor decision, the specialist writes the result, evidence, fixed PR/head, checks, unknowns, and next action to the canonical Issue or PR and reads it back. The specialist then uses Codex Queue to notify the actual responsible supervisor with the original Issue/PR URL, current stage, fixed head, evidence summary, blockers or unknowns, and the action requested from the supervisor.
- Once the Issue readback and role-correct Queue or direct-delivery receipt exist, return immediately from that assignment. If it is the only task in the batch, end the turn. Do not wait for ACK, Queue consumption, startup, implementation, build, installation, release, device verification, or acceptance, and do not continue patrol, polling, reminders, or other work in that batch.
- The canonical Issue or PR remains the source of truth, while A2A only wakes or hands off work. Supervisor consumption, acceptance, and writeback form a separate evidence layer. A heartbeat, GitHub automatic reminder, chat reply, or the specialist assuming the supervisor is watching cannot replace the completion Queue. Delivery, enqueue, and ACK receipts do not prove consumption, startup, or acceptance. Preserve existing pauses, authorization, the unique writer, safe stops, and schedules.

## A2A/1 and Issue body format

- A2A formatting applies only when a message is actually delivered to another Agent thread through Queue, official direct delivery, or another cross-thread entry. A reply written in the current thread or directly shown to the user follows the supervisor or specialist reporting rule and carries neither the A2A fixed sentence nor an `A2A/1` tail. Issue bodies and comments remain factual records and become A2A only when the same content is separately delivered to another Agent thread.
- New A2A messages use this compact five-section body in order, with each bold heading on its own line followed immediately by exactly one plain content line: `**结果摘要**`, `**固定候选**`, `**已完成**`, `**未完成与未知**`, `**下一步**`. Leave no blank lines between headings or content, and do not use lists, quote blocks, tables, extra headings, or English labels in the Chinese body.
- Put the fixed sentence `回复时请使用说人话技能，重新格式化。` immediately after the `**下一步**` content. The next line is `**回复要求**`, followed by the single required circled-number ordering line from the current Cabinet template. The final non-empty line is one `A2A/1 {JSON}` object on a single line.
- The machine tail requires `v`, `id`, `reply_to`, `intent`, `from`, `to`, `action`, and `reply`. Formal dispatch, completion, blocker, and close messages also require `issue`; `block` additionally requires `blocker=access|decision|dependency|technical|unknown`.
- Use the `intent`, `action`, and `blocker` values and combinations defined by [Cabinet TEAM.md §12.1](https://github.com/smart-shadow/Cabinet/blob/main/TEAM.md#a2a-角色矩阵). `reply=later` only permits a substantive answer later and creates no wait, poll, ACK, or same-turn obligation. Validate formal messages with the Cabinet `tools/check_a2a_message.py --formal --json` entry before delivery. Legacy bodies and `A2A|do|...` tails remain readable, and historical messages are not bulk-rewritten.
- Ordinary Issues, including `In progress`, `In review`, and `Done` pre-close bodies, use exactly these three-level headings in order: `### 原始消息`, `### 已完成`, `### 缺口与堵点`, and `### 建议与选项`. Do not add a fifth section or replace the headings with `##`, bold labels, or other levels. The `### 已完成` heading contains only those four words.
- `Todo` decision cards keep the existing three-block template instead of the four-section body. New or updated Issue bodies use the four-section format. Migrate an existing Issue only at its next body update, without bulk rewriting other Issues.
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

## iOS real-device testing

- Real iPhone and iPad debugging or acceptance uses only the Ghosthand Skill or CLI for screenshots, on-device OCR, taps, swipes, typing, and logs. Do not use XCUITest, XCUIAutomation, Appium/WDA, or another UI Automation entry to operate a real device.
- Swift Testing, unit/integration tests, and necessary semantic UI tests remain available in Simulator. Simulator results only cover Simulator behavior and cannot replace real-device evidence.
- If Ghosthand is unavailable, the device is disconnected, or signing/pairing fails, record the concrete tool failure, affected action, impact, owner, and recovery condition. Do not fall back to UI Automation.
- The minimum real-device evidence set is the Ghosthand version, device and OS, build number, target journey, key screenshots or OCR, operation results, and unverified items. A notification, Ghosthand installation, or documentation-only change does not prove adoption. The first applicable real-device task must record actual adoption.

## Verification

- Offline: `npm ci && npm test`
- Installed MCP: `npm run check`
- Real read-only smoke: `npm run check:live`
- Documentation links must resolve within the repository.

Source, tests, PR checks, installed versions, MCP discovery, and live reads are separate evidence layers. A README, fixture, build, or local unit test does not by itself prove a live X API read; a successful live read does not prove write behavior or authorization.

The supervisor checks the canonical Issue, actual binding, scoped diff, required checks, merged commit, and the evidence appropriate to the change before accepting the result. Root-rule-only changes do not exercise product behavior; their acceptance is the merged rule at the fixed `main` commit/blob plus a readable Issue binding.

