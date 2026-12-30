# Docs as Code: how this documentation is maintained

This documentation is treated like code. It lives in this repository next to the code it describes, is written in Markdown with Mermaid diagrams, is versioned by git, and changes in the same commit (or pull request) as the code. `main` is protected: every change comes through a branch and a pull request, so a docs change and the code change it describes go into the same pull request.

## Principles

1. **Same repository, same commit.** A code change that changes behaviour, structure or a decision updates the docs in the same commit (or pull request).
2. **Plain text only.** Markdown for text, Mermaid for diagrams. No Word files, and no images of diagrams that cannot be edited. The notes in `doc/` (`doc/MapAPI.md`, `doc/rider-pages.md`, `doc/rider-testing.md`) are project files. They are not part of this docs set.
3. **Single source of truth.** Each fact lives in one place and is linked from elsewhere. Diagrams live in `03-c4-model/`, and arc42 links to them instead of copying them.
4. **Decisions are history.** An accepted ADR is never rewritten. A new decision supersedes it.
5. **Traceable requirements.** Every requirement has an ID in the RTM, and that ID never changes or gets reused.
6. **Reviewed like code.** Docs changes get the same review as code changes.
7. **Truthful and current.** Docs describe the code as it is. Anything inferred is marked `(inferred)`. Outdated docs are a bug.
8. **No secrets.** Docs name environment variables, never their values.

## Where things live

| Folder | Pillar | Contents |
|--------|--------|----------|
| [02-arc42](../02-arc42/README.md) | arc42 | The full architecture, 12 sections |
| [03-c4-model](../03-c4-model/README.md) | C4 model | System context, container, component, code and deployment diagrams |
| [04-adr](../04-adr/README.md) | ADR (MADR) | One file per architectural decision, with the index and the template |
| [05-rtm](../05-rtm/README.md) | RTM | Requirements traceability matrix |
| `parts/` | None | [The `siam` part](../parts/siam-branch.md): the work of one branch, with what exists and how it works. [Rendering and speed](../parts/rendering-and-speed.md): how each page is made, and the measurements. [API table](../parts/api-table.md): every address of the API with its page, action and role. |

## When code changes, update the docs

| Change in the code | Update |
|--------------------|--------|
| New feature or user-visible behaviour | RTM: new row. arc42 §6 if it adds an important flow. |
| Feature removed | RTM: status `Removed` (keep the row). Remove it from arc42 and C4. |
| Change to a page or a shared component of the `siam` part | [The `siam` part](../parts/siam-branch.md): the table at the top, the section of the page, and its row in "What differs from the design". |
| New page, or another way to make one (static, on the server, in the browser) | [Rendering and speed](../parts/rendering-and-speed.md): the row of the page, with the reason. arc42 §5: the table of pages. |
| A page calls another address of the API, or stops calling one | [API table](../parts/api-table.md): the row of the address. |
| New or changed test | RTM: Verification column. |
| New framework, library, database or service | New ADR. arc42 §4. C4 Level 2. |
| New external system or API | C4 Level 1. arc42 §3. |
| New module, layer or major component | C4 Level 3. arc42 §5. |
| New entity or schema change | C4 Level 4 (domain model), arc42 §8 persistence. |
| Deployment, hosting or environment variable change | arc42 §7. C4 deployment diagram. |
| Auth, logging, error-handling or validation change | arc42 §8. |
| New risk or shortcut taken | arc42 §11: a new row with the next free `R-` number. |
| Risk fixed | arc42 §11: move the row to the closed table, with the date and the evidence. Keep the ID. |
| New domain term | arc42 §12 glossary. |

## Workflow

1. Change the code and the affected docs (table above) together, in the same commit or pull request.
2. For an architectural decision, copy [`../04-adr/template.md`](../04-adr/template.md) to the next number, set `status: proposed`, and include it in the same commit or pull request.
3. Before the commit, check the links and the paths that the docs name. Run the checks listed under "Automated checks" if the tools are installed.
4. When the change lands, set the ADR status to `accepted`, and add the ADR to the index and to [arc42 §9](../02-arc42/09-architecture-decisions.md).
5. Update the Status table in [docs/README.md](../README.md) with the date and the commit of the update.

## Writing an ADR

- Write one when a decision is hard to reverse, affects structure or quality, or someone will later ask "why did we do it this way?".
- File name: `NNNN-short-title-in-kebab-case.md`, next free number, never reused.
- Use the MADR template. Keep it readable in about two minutes.
- Status flow: `proposed` → `accepted` (or `rejected`) → later `deprecated` or `superseded by ADR-NNNN`.
- Never edit the content of an accepted ADR. Write a new one and mark the old one superseded.
- Add the new ADR to the [ADR index](../04-adr/README.md) and to [arc42 §9](../02-arc42/09-architecture-decisions.md).

## Updating the RTM

- New requirement: a new row with the next free `FR-` or `NFR-` number.
- Fill Design (arc42 or ADR link), Implementation (source paths) and Verification (test paths, or the plain words `None (no automated test)`, without backticks). Name a test only if it really checks the requirement. If it checks only a part, say which part in brackets.
- Status: `Implemented`, `Partial`, `Not implemented`, `Unverified` or `Removed`. Put the reason for `Partial` or `Unverified` in the gaps list, not in the Status cell.
- Update the coverage summary and the gaps list.

## Diagrams

- Mermaid code blocks only, so diagrams render on GitHub and diff in reviews.
- Follow the C4 notation in [`../03-c4-model/README.md`](../03-c4-model/README.md). Every box has a name, a type, a technology and a one-line responsibility. Every arrow has a label.
- Use the same names for the same things in every diagram and page. The names are listed in the C4 README.

## Style guide

- Plain English, short sentences, present tense ("The API validates the token").
- Relative links between docs files. Repository paths in backticks, for example `src/proxy.ts`.
- Mark anything not confirmed by code or a document as `(inferred)`.
- No secrets, personal names, private emails or phone numbers. Use roles.
- If a section does not apply, write `Not applicable:` and the reason.

## Review checklist (for every change)

- [ ] Docs affected by this change are updated (see the table above).
- [ ] A new decision has a new ADR. No accepted ADR was rewritten.
- [ ] New or changed requirements are in the RTM with code and test paths.
- [ ] Diagrams still match the code, and the names are consistent.
- [ ] All links work, and all paths in the RTM exist.
- [ ] No secrets or personal data.

## Automated checks

CI (`.github/workflows/ci.yml`) checks the code, not the docs, and no docs check script is committed. On 2026-12-30 a script outside the repository checked the links, the anchors and the paths. Optional tools that fit this setup:

| Check | Tool | Command |
|-------|------|---------|
| Markdown style | markdownlint-cli2 | `npx markdownlint-cli2 "docs/**/*.md"` |
| Broken links | lychee | `lychee docs/` |
| Diagram syntax | mermaid-cli | `npx -p @mermaid-js/mermaid-cli mmdc -i <file>.md -o <out>.md` |
| Leaked secrets | gitleaks | `gitleaks dir docs` |
