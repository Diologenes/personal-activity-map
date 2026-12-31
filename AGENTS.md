# Project Rules

## Refactoring Rules

- Treat existing behavior as the spec. Only change behavior when explicitly requested.
- Preserve business logic, UI interactions, validations, boundaries, defaults, error handling, messages, and logging.
- Do not add unrequested features, UX changes, or extra safeguards—even under broad prompts like "fix everything bad".
- Report suspected bugs and improvement ideas separately; wait for approval before implementing them, and proceed with technical refactoring in the meantime.
- When in doubt, preserve existing behavior.

## Colors

- Always use CSS variables that reference existing colors in the project palette. Do not hard-code color values.
- Exception: In `src/app/map/themes/map-style-*.json`, write every palette color as a literal `rgba(r, g, b, a)` with explicit alpha (`1` for opaque colors) so Maputnik can load each style directly. Never use CSS `var(...)` in these files.
