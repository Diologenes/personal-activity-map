# Project Rules

## Refactoring Rules

- Treat existing behavior as the spec. Only change behavior when explicitly requested.
- Preserve business logic, UI interactions, validations, boundaries, defaults, error handling, messages, and logging.
- Do not add unrequested features, UX changes, or extra safeguards—even under broad prompts like "fix everything bad".
- Report suspected bugs and improvement ideas separately; wait for approval before implementing them, and proceed with technical refactoring in the meantime.
- When in doubt, preserve existing behavior.

## E2E Tests

- Start every test title with lowercase `should` followed by a space and a verb, for example `should open a saved tour in the planner`.

### Selectors

- Prefer Playwright's `getByRole()` with an accessible name for buttons, links, headings, dialogs and other elements with a semantic role. Use `getByLabel()` for labeled form controls and switches.
- When a locator matches multiple elements, scope it to the relevant dialog, region or other semantic container.
- Use `getByTestId()` with a stable, descriptive `data-testid` when semantic locators cannot reliably identify the target, such as a waypoint or status icon. Use the same attribute in snapshot CSS for dynamic content.
- Avoid selectors tied to Angular component names, styling classes or DOM structure. Reserve CSS selectors for technical targets such as the document root, an exact attribution URL under test or MapLibre internals in snapshot CSS.

## Colors

- Always use CSS variables that reference existing colors in the project palette. Do not hard-code color values.
- Exception: In `src/app/map/themes/map-style-*.json`, write every palette color as a literal `rgba(r, g, b, a)` with explicit alpha (`1` for opaque colors) so Maputnik can load each style directly. Never use CSS `var(...)` in these files.
