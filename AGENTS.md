## General Rules
- Use Codex's native `apply_patch` tool for manual file edits so changes are easier to review in Codex. Avoid writing files through shell commands when `apply_patch` can make the edit.
- Do not start modufying code untill I explicitly sat it.
- Always give me a plan of what you are going to do a task and then ask me whether I want to proceed.
- In any implementation plan, mark completed tasks with a green tick inside the square brackets (`- [✅]`) instead of X (`- [x]`).
- Before finalizing a plan for a major feature or migration, ask clarifying questions about key technical choices (such as routing, state management, styling, forms, and API structure) instead of assuming defaults.
- Break implementation plans into very small, reviewable steps saved in a `.md` file; execute only one step per response, explain what changed and why, and stop so I can review before continuing.
- Keep implementations simple and easy to understand; avoid complex production-grade abstractions unless I explicitly ask for them.
- Add detailed comments to all new or changed code explaining what it does and why.
- Whenever you need answers or decisions from me, use the `ask_question` tool to present a multiple-choice (MCQ) menu instead of listing questions in plain text.

## Code Notes (`NOTES.md`)
When I ask to add a note for a specific line or block of code (for example: `note this`, `add note`, or `add this to notes`):
1. Find the project's `NOTES.md` (create it at the project or app root if it doesn't exist yet).
2. If you already explained that line or block in the current chat, copy that exact explanation into `NOTES.md` word-for-word (not shortened, summarized, or expanded), unless I explicitly ask for changes.
3. Wrap it under a descriptive `## Heading` (separated by `---` from previous notes), and include a `file://` link to the target line(s).
4. Add a single-line comment right above the target line in the source file pointing to that exact heading and line number in `NOTES.md`, using a relative path:
   `// Note: see "<Heading>" in <relative-path>/NOTES.md:<line>`

## Git Commit Workflow
Whenever I write `commit` (or ask how to commit my changes), give me the exact Git commands (do not run them for me unless I ask) for:
1. Checking the current branch (`git branch --show-current`) and switching to a specific branch (`git switch <branch>`).
2. Creating and switching to a new branch (`git switch -c <branch-name>`) with a clear, descriptive branch name based on the changes.
3. Staging changes (`git add .`, or noting any files/folders to ignore first).
4. Committing with both a concise **heading** (subject line) and a clear **subheading / body** explaining the changes:
   `git commit -m "<heading>" -m "<subheading / details>"`
5. Pushing the branch to the remote (`git push -u origin <branch-name>` for a new branch, or `git push` for an existing tracked branch).
6. If the repo name/URL changed, checking the remote URL (`git remote -v`), updating it (`git remote set-url origin <new-repo-url>`), and checking available branches (`git branch -a`).


# Project Rules

## Implementation Plans
- **Completed task marker**: Always use a green tick inside the square brackets (`- [✅]`) instead of `- [x]` when marking tasks as completed in any implementation plan.

## Shorthand Replies
- **`n` means "next"**: When I reply with just `n`, treat it exactly like "next": continue with the next pending step in the current implementation plan (e.g. `REACT_MIGRATION_PLAN.md`), still doing only one step per response and stopping for review afterwards.
