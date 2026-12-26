# AOE Community

**What changed when another agent took over?** A small offline tool for comparing two handoff records. Runs on Node.js 22+ with zero package dependencies. [中文说明](README.zh-CN.md)

Imagine your assistant is moving a train journey to Thursday. You asked it to keep Friday's ticket until Thursday is confirmed. A new assistant takes over. Its notes look plausible. Did the original constraint survive?

## Run the example

```sh
git clone https://github.com/3338902669-ops/AOE-Community.git
cd AOE-Community
node cli.mjs train.json
node --test
node bench.mjs
```

[train.json](train.json) is fictional. The report shows four changes.

| Record | Observation | Follow-up question |
| --- | --- | --- |
| keep-friday | Missing from the second snapshot | Who is still tracking the original ticket? |
| thursday | Alex → Sam | Did Sam take over? |
| thursday | waitlist label removed | Did a seat become available? |
| thursday | cancel permission added | Who authorized that change? |

The tool cannot answer those questions. A label is a statement someone supplied. It does not prove a ticket, a permission, or even a real transaction exists. A clean diff can describe two equally wrong snapshots.

## Bring your own snapshots

Supply one JSON object with arrays named `before` and `after`. Each row has exactly four fields.

- `id` identifies a commitment. Unique per snapshot. Use the same ID on both sides.
- `owner` is a label or explicit `null`.
- `evidence` and `permissions` are unordered arrays of distinct labels.

Labels are case-sensitive strings of 1–128 Unicode code points without whitespace or ASCII controls. Limit each list to 64 labels and each snapshot to 500 rows. Use trusted, bounded JSON with unique field names. The standard JSON parser keeps the final occurrence of repeated object keys. Prefer opaque placeholders over sensitive identifiers.

New and missing IDs produce one event each. Matched IDs produce up to three events in owner, evidence, permissions order. IDs and set differences use JavaScript string sort order. No timestamps or external lookups.

```sh
node cli.mjs train.json --check
# stdin alternative
node cli.mjs - < train.json
```

Exit 0 for a valid report, 1 for changes with `--check`, 2 for invalid input or usage. Changes can be legitimate. Review them before acting.

## Local MCP integration

Use this entry in a compatible client's MCP configuration. Replace the example path with an absolute path. The server uses [MCP stdio](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports) and targets protocol revision 2025-06-18.

```json
{
  "mcpServers": {
    "aoe-community": {
      "command": "node",
      "args": ["/absolute/path/to/AOE-Community/mcp.mjs"]
    }
  }
}
```

Call `compare_handoffs` with the contents of train.json as arguments. The first text block contains the same JSON report as the CLI. The tool accepts data inline and cannot fetch records or execute actions. The client may forward inputs or outputs to a model. Use synthetic data for evaluation.

## Reproduce the fixture check

`node bench.mjs` enumerates 13 single-record states (absent, or 3 owners × 2 evidence sets × 2 permission sets). Across 169 ordered pairs the expected counts are 13 unchanged and 156 changed. This checks event categories on a small finite input space. It measures neither production reliability nor model performance.

## Scope and contributions

AOE stands for Agent Organization Engine. This independently written community edition implements a record comparison exercise inspired by our [public essay](https://jasyues.substack.com/p/is-it-still-the-same-ai-team-if-everyone). It has no production control plane, task executor, authorization service or organizational learning system.

Issues and pull requests are welcome. Include a minimal fictional input, the expected report, your Node version and a regression test. Keep real logs, credentials and customer data out of issues. Run both checks above before submitting changes.

[MIT license](LICENSE) applies to this repository.
