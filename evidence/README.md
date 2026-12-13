# Evidence

Everything here was captured by running the project, not edited by hand. Each
text file was written with `tee`, so the screenshot beside it shows the same
run that produced the file.

## Command output

| File | What it shows |
| --- | --- |
| `before-lint.txt` | `npm run lint` on the untouched starter — 9 warnings |
| `before-test.txt` | `npm test` on the untouched starter — 4 passing |
| `before-cli.txt` | `npm start` on the untouched starter — the reference report |
| `after-lint.txt` | `npm run lint` after the refactor — 0 warnings |
| `after-test.txt` | `npm test` after the refactor — 4 passing |
| `after-cli.txt` | `npm start` after the refactor |
| `cli-diff.txt` | `diff` of the two reports — no output, they are identical |

The baseline was taken before the first edit, on commit `6483fe7`, and is what
every later change was diffed against.

## Screenshots

| File | What it shows |
| --- | --- |
| `screenshots/01-install.png` | `npm install` |
| `screenshots/02-before-lint.png` | 9 ESLint warnings on the starter |
| `screenshots/03-before-test.png` | 4 tests passing on the starter |
| `screenshots/04-before-cli.png` | the starter's report |
| `screenshots/05-after-lint.png` | ESLint clean after the refactor |
| `screenshots/06-after-test.png` | 4 tests still passing |
| `screenshots/07-after-cli.png` | the same report, after the refactor |
| `screenshots/08-cli-diff.png` | the `diff` returning nothing |
| `screenshots/09-github-commits.png` | one refactor per commit on `refactor` |
| `screenshots/10-github-pull-request.png` | the pull request |
| `screenshots/11-github-files-changed.png` | the files the pull request changes |
