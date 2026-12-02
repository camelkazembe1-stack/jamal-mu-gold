# JAMAL UI AND DESIGN RULES

This file stores the permanent interface and design rules established by the project owner.

These rules are separate from `WORKFLOW.md`:
- `WORKFLOW.md` defines how development work must be carried out.
- `rule.md` defines how JAMAL's interface and features must look and behave.

## 1. Button Layout and Shape

- Buttons displayed as a grid must be square.
- Use an equal width and height for each button (`aspect-ratio: 1 / 1`).
- On desktop screens, display **8 buttons per row** when the available screen width allows it.
- On phone screens, display **3 buttons per row**.
- Keep button dimensions consistent within the same grid.
- Button labels must fit inside their buttons. Allow text to wrap onto multiple lines; do not let text overflow outside the button.
- Keep labels readable and centered.
- Do not add explanatory description text inside action buttons; use only the button label.
- Automatically scale button-label text to fit the available square button size while keeping it readable.
- Use a distinct, suitable background colour for each action button and include a matching emoji in its label.
- Keep page views focused on working content; omit redundant page titles, back buttons, and explanatory header text when navigation is handled by the system.

## 2. Applying These Rules

- Read this file before implementing or changing JAMAL interface components.
- Apply these rules to new buttons and to existing buttons whenever the requested change affects their layout or styling.
- Do not silently replace or contradict an established rule. If a new request appears to conflict with a rule, clarify the intended change with the project owner.
- Add further rules to this file when the project owner establishes them.
- Preserve all unrelated rules when updating this file.

