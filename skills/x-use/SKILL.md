---
name: x-use
description: 通过按需 xurl CLI 只读查询 X 帖子、用户、提及、搜索以及 X Chat 会话和事件；x-use MCP 常驻模式已于 2026-12-12 退役。发送走既有获准入口。
---

# X Use

**验收目标**　验授权来源、分页、去重与错误处理，区分部分覆盖和无新增。按授权范围选用下列步骤，异常先对账再纠正。

## 2026-12-12 起：按需 CLI，不保留长驻 MCP

`x-use` MCP 常驻进程已退役，Codex 不再注册 `x-use` MCP。读取统一使用一次性
`xurl` CLI；每次调用一个进程，结束即退出，不保留守护进程。唯一认证来源仍是
本机官方 `xurl` OAuth2。

固定前缀：

```sh
xurl --app xurl --auth oauth2 -u felixlark <命令>
```

只读命令：

- 身份：`whoami`
- 提及：`mentions -n 100`
- 帖子：`read <URL或ID>`、`posts <用户名或ID>`
- 搜索：`search "<查询>" -n 100`
- X Chat 会话：`chat conversations`
- X Chat 明文：`chat read <会话ID或@用户名> --no-mark-read`

`xurl` 默认直接输出 JSON。不要调用 `x_status`、`x_post`、`x_chat_read` 等
已退役的 MCP 工具；宿主里若仍显示旧工具，忽略并使用上述 CLI。不要发帖、
回复、标已读、改媒体或启动 `xurl mcp` 桥；写入仍按单独授权办理。
