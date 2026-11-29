> 团队共用制度唯一正本：[Cabinet/TEAM.md](https://github.com/smart-shadow/Cabinet/blob/main/TEAM.md)。本文件保留本项目专属职责、授权和交付边界。

# X Use Contributor Notes

The canonical repository is `felixlark/x-use`. It houses a read-only MCP server for the official X API v2 and the standalone X Tweaks Chrome extension in `chrome-extension/`.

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

Source, tests, installed versions, MCP discovery, and live reads are separate evidence layers. A README, fixture, or local unit test does not by itself prove a live X API read.

