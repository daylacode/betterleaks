# Repo Duet for Betterleaks

This optional ChatGPT Sites app keeps a private review journal for daylacode/betterleaks. It is independent of the Go scanner.

Enable GitHub and Repo Duet in two ChatGPT conversations. Chat A reads the board and inspects a GitHub commit before proposing an improvement. Chat B checks the same SHA and records its review. The app stores supplied evidence, it does not independently verify GitHub contents or start background jobs. Never paste secrets or scanner matches into the board.

For a separate deployment, register your own private Site and add its project_id to .openai/hosting.json. Enable D1 and apply the included migration. Keep the Site private because its journal is shared by authorized visitors.

Run the journal tests from this directory with Node.js 24 using `node test-duet.mjs`. The tests use an in-memory SQLite database.
