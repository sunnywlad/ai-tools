# ai-tools

Five small tools for people who work with Claude every day, on code or on complex decisions. Each one works on its own. [Version française](README.fr.md)

| Tool | The problem it solves |
|---|---|
| [decision-worksheet](decision-worksheet/) | A long chat mixes ten decisions. This prompt makes Claude turn them into a page with one answer field per decision |
| [worksheet-mod](worksheet-mod/) | The same idea inside Claude Code: open questions appear in a pane beside the chat, and Claude reads all your answers at once |
| [claude-tokens_in_sessions](https://github.com/sunnywlad/claude-tokens_in_sessions) | One Claude Code session uses up the whole 5-hour window. Type `count:25` and the task stops near 25% of it |
| [codex-bridge](https://github.com/sunnywlad/codex-bridge) | You copy messages between Claude Code and Codex by hand. The bridge lets the two sessions talk to each other |
| [MiniVox](https://github.com/sunnywlad/minivox) | Dictation needs a cloud service or a graphics card. MiniVox runs live French dictation on a small laptop |

## Try it

The quickest one needs no install. Open [`decision-worksheet.md`](decision-worksheet/decision-worksheet.md), paste its content at the start of a chat on claude.ai, then ask for a decision worksheet about your problem.

To open the decision pane in Claude Code:

```sh
git clone https://github.com/sunnywlad/ai-tools.git
CLAUDE_CODE_PLUGIN_DIRS="$PWD/ai-tools/worksheet-mod" claude
```

The three other tools have their own repository, with their own instructions.

## Status

Built and used on Linux. The pane relies on a Claude Code plugin interface that is still in early access and may change.

## Credits and licence

- codex-bridge is an enriched version of [codex-claude-bridge](https://github.com/abhishekgahlot2/codex-claude-bridge) by abhishekgahlot2.
- MiniVox is a fork of [WhisperWriter](https://github.com/savbell/whisper-writer) by savbell.

[MIT](LICENSE) for this repository. The linked repositories have their own licence.
