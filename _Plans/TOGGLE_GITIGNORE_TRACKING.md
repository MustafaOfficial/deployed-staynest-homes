# Toggle Local Files in Git

**Status:** `TRACKED`
_(When acting on this file, update this status to `TRACKED` or `NOT TRACKED (ignored)`.)_

`Plans/`, `AGENTS.md`, `GEMINI.md` (`.gitignore`) · `NOTES.md` (`client/.gitignore`)

## TRACK (re-track)

```powershell
# Not committed:
git restore .gitignore client/.gitignore
git restore --staged Plans/ AGENTS.md GEMINI.md client/NOTES.md

# Already committed (remove lines from .gitignore files first):
git add .gitignore client/.gitignore Plans/ AGENTS.md GEMINI.md client/NOTES.md
```

## UNTRACK (ignore & untrack)

```powershell
# Add lines back to .gitignore files first:
git rm -r --cached Plans/ AGENTS.md GEMINI.md client/NOTES.md
git add .gitignore client/.gitignore
```
