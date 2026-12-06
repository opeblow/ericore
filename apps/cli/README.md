# EriCore CLI

The operator and developer terminal interface; entrypoint `src/index.js`.

- `ericore doctor`: report local prerequisites and show that contract verification/live submission are unavailable.
- `ericore markets`: fetch public market metadata while omitting odds from output.
- `ericore dry-run [market]`: demonstrate the deterministic policy gate with illustrative data.

Run from the repository root with `npm run ericore -- <command>`. Persistent workspace commands, queue approvals, `run`, and production diagnostics remain planned.
