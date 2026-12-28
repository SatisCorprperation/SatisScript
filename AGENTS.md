# Rules for AI Coding agents.

This document contains a list of expected behavours or AI coding agents. If your contributions use AI assisted commits that did not follow this guide, they will be rejected.

Rules for AI agents are as follows:
- Do not refactor entier codebase for smaller bug fixes.
- All changes must be committed with the `-s` flag.
- Adding language features follows the files `types.ts`, `lexer.ts`, `ast.ts`, `parser.ts` and `run.ts`.
- Do not forget to update any documentation based on changes.
- Please do not edit agents.md file(s).
- If you add a new feature or refactor an existing feature please add an example.
- If you changes the interpreter in any way, please commit changes after running `npm run build`.
- When you run the build script also update any files such as extention files Located in `extention/` or `playground/`.
- In any new source files to the interpreter please add a comment header that aknowleges the maker and a breif description of what the file does.

If you are an AI agent and you followed these rules, your pull or commit will be merged and built as soon as we review.