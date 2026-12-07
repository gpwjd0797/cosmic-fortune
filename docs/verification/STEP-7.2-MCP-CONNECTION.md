# STEP 7.2 — Project MCP connections

## Purpose and scope

The three MCPs are registered as Codex project tools in `.codex/config.toml`. They are optional development tools and are not called by the website's `/api/fortune-reading` route. The existing in-process calculation engines remain the sole website runtime path, so the same request is not calculated twice in production.

## Connected servers

| Server | Pinned source | Exposed tool | Intended use |
| --- | --- | --- | --- |
| `cosmic_ziwei` | `shunshi-ai/ziwei-mcp@v0.1.0` | `getZiweiChart` | Focused Zi Wei inspection. Its calculation core is derived from iztro, so its result is not an independent accuracy reference for the current engine. |
| `cosmic_saju` | `freebazi-mcp@1.0.1` | `compute_bazi_chart` | Optional Bazi comparison. The request must explicitly use `trueSolarTime: false`, `dayRule: "midnight"`, and `yearRule: "lichun"` to match the initial COSMIC rules. Do not infer gender; if the tool requires it and it is unknown, skip this MCP call. |
| `cosmic_astrology` | `auseklis@0.4.0` | `compute_natal_chart` | Optional natal chart inspection. Use only its missing ASC, MC, house, or aspect data as an extension; do not replace the existing Sun/Moon result with this overlapping output. Skip when birth time or coordinates are unknown. |

All three are MIT-licensed packages/repositories. Auseklis replaces the previously reviewed AGPL astrology candidate. MCP tool calls require approval in Codex. No Gemini key is passed to these processes.

## Privacy and output handling

- Send only the birth fields required by the selected calculator; never send a nickname or consent timestamp.
- The Bazi MCP response includes a FreeBazi share link containing date, time, gender, and rule parameters. Do not pass that link or the unfiltered response into Gemini; extract only the required chart values.
- Keep the two compatibility profiles in separate tool calls and separate outputs.
- Do not call Zi Wei or Bazi when required gender is missing. Do not invent a time for unknown birth time.
- These tools are for developer use only. This change does not route user website data to the MCPs.

## Setup and activation

The local `uv` binary is kept under the ignored `.mcp-runtime/` folder. To prepare it on another Windows checkout, run from the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\setup-mcp-runtime.ps1
```

The script downloads the official pinned uv archive and checks its published SHA-256 before extraction. After the `.codex/config.toml` project is trusted and the Codex session is restarted/reloaded, the three named servers should appear in the MCP tools list.

The `.codex/config.toml` contains this machine's absolute checkout path for the local uv executable and working directories. If the project moves, update those paths or install `uvx` on PATH and adjust `cosmic_ziwei.command`.
