# AGENTS.md

Read this before you contribute to this repository as an AI coding agent (Claude Code, Codex, Copilot,
Cursor or any other). Several people and their agents work here at once, so everyone follows the same steps.

Tjusterby Tycoon is a short incremental parody game, in Swedish, with a three.js diorama map: plain
JavaScript (ES modules) built with Vite. `README.md` describes the game. `CLAUDE.md` is the detailed reference
for the commands, the architecture and the code conventions: it is written for Claude Code, but every agent
should read the parts it touches.

## Work starts with an issue

Every piece of work has a GitHub issue on `Muksiz/tjusterby` before anyone starts on it.

- Before you start, look for an issue that covers the work (`gh issue list`, `gh issue list --search "…"`).
  If there is none, create one first: a clear title, what needs doing and why, and when it counts as done.
- Something that needs doing but is outside the task in hand (a bug you noticed, a follow-up, an idea) gets an
  issue of its own in `backlog`. Don't quietly fix it in an unrelated pull request, and don't leave it only in a
  chat or a code comment.
- One issue per piece of work. Split a big job into several issues and link them to each other.

## Keep the issue's state current

An issue's state shows who is doing what, so update it as the work moves, not only at the end. The state is a
label:

| State         | How it shows                                                         | When                                              |
|---------------|----------------------------------------------------------------------|---------------------------------------------------|
| `backlog`     | label                                                                | The issue exists, but no one has started on it.   |
| `in progress` | label, and the issue assigned to whoever runs the agent              | From the moment you start work.                   |
| `blocked`     | label, plus a comment saying what it waits on                        | Work can't go on until something else happens.    |
| `in review`   | label, and the pull request linked                                   | A pull request is open and waits for review.      |
| done          | the issue is closed (by the merged pull request: `Closes #N`)        | The change is merged to `main`.                   |

- An issue has one state label at a time: remove the old one when you add the next
  (`gh issue edit N --remove-label backlog --add-label "in progress"`).
- If a label doesn't exist yet, create it (`gh label create "in progress"`), or ask someone with access to.
- Before you start, check that the issue isn't already `in progress` with someone else. If it is, ask instead of
  starting.
- If you stop partway through, comment on what is done and what is left, and set the state back to `backlog`
  (or `blocked`).
- An issue that turns out not to be needed is closed as not planned, with a comment saying why.

## Branches, commits and pull requests

- Never commit to `main`. Work on a feature branch and open a pull request into `main`.
- Keep a pull request to one issue, and put `Closes #N` in its description so merging closes the issue.
- Write commit messages, code comments and pull request text in English. Everything the player sees is Swedish.
- Don't merge your own pull request unless the person you work for tells you to.

## Before you open a pull request

There are no tests and no linter, so check by hand:

- `bun run build` succeeds, and the build makes no external requests (fonts are self-hosted).
- For any change to the game's numbers or rules: `bun run sim 4 ostbanan` and `bun run sim 4 googol`. Both
  routes should still finish in about 45 minutes.
- Game rules stay in `src/game.js`, with no DOM or three.js, so the simulator keeps working.
- Update `README.md` when gameplay changes, and `CLAUDE.md` when the architecture or conventions do.
- Try the change in the game (`bun run dev`, and `?dev` for endless resources).
