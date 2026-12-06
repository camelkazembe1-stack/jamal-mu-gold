# JAMAL PROJECT DEVELOPMENT WORKFLOW

## Purpose
This workflow defines the mandatory development process for all future changes to the JAMAL project.

The goal is to implement requested changes safely without damaging the project, breaking existing functionality, or affecting unrelated features. Every development task must follow these steps in order.

## STEP 1: RECEIVE THE USER'S REQUEST
- Receive and understand the user's request.
- Identify exactly what the user wants.
- Do not start coding before understanding the request.
- Do not ask for confirmation or permission after the user has clearly requested a change. Treat the user's demand as authorization to implement it and proceed directly.
- Do not interrupt implementation with approval questions, repeated confirmations, or requests to restate an already clear instruction.
- Ask a question only when a genuinely essential detail is missing and implementation cannot safely or correctly proceed without it, or when the request is materially ambiguous.

## STEP 2: INSPECT THE REPOSITORY
- Inspect the current GitHub repository state before making changes.
- Understand the existing project structure.
- Read relevant source files and existing development instructions.
- Check the current implementation of the requested feature.
- Identify dependencies and possible effects on other features.

## STEP 3: IDENTIFY FILES TO CHANGE
Carefully determine which files need to be:
- **Edited:** Existing files that require modifications.
- **Deleted:** Unnecessary, duplicated, or conflicting files.
- **Created:** New files required to implement the request.

Before changing any file:
- Inspect its existing contents.
- Understand its purpose and dependencies.
- Avoid creating duplicate implementations.
- Never delete files without a clear technical reason.

## STEP 4: IMPLEMENT THE REQUEST
- Implement the requested changes using the existing project architecture.
- Edit, delete, or create only the necessary files.
- Follow existing coding standards and conventions.
- Preserve existing functionality and unfinished work.
- Avoid unnecessary changes.
- Keep the implementation clean, efficient, and maintainable.

## STEP 5: TEST ALL CHANGES
Test the implementation in the available development environment before pushing to GitHub.

Testing must include:
- Confirming that the requested feature works.
- Checking for relevant JavaScript, HTML, CSS, backend, and other errors.
- Checking dependencies and loading behavior.
- Confirming that existing functionality still works.
- Checking for regressions caused by the changes.

If errors are discovered, fix them and test again. Never push changes that have not been tested.

## STEP 6: PROTECT UNRELATED FUNCTIONALITY
Changes must address only the user's request.

- Do not modify unrelated features or files.
- Do not introduce unnecessary changes.
- Do not break existing functionality.
- Preserve unfinished and unrelated work.
- Avoid duplicated or conflicting implementations.

A requested fix must not create new problems elsewhere in the project.

## STEP 7: PROTECT THE ENTIRE PROJECT
Project safety is mandatory.

- Never destroy the existing project structure.
- Never overwrite working code unnecessarily.
- Never delete important files without a clear reason.
- Never remove existing features without authorization.
- Preserve existing data and functionality.
- Make controlled, minimal changes.
- Investigate risks before proceeding.

If an implementation could seriously damage the project, stop and investigate before continuing.

## STEP 8: COMMIT AND PUSH TO GITHUB
After implementation and successful testing:

1. Review all modified, created, and deleted files.
2. Confirm that only relevant changes are included.
3. Commit the completed changes in one organized commit for the requested batch.
4. A clear user request is authorization to implement and commit the requested change; push the commit directly to the correct GitHub repository without asking for an additional confirmation.
5. Confirm that the push succeeded.
6. Report the commit and summarize the changes.

Never overwrite unrelated GitHub work or push broken code.

## STEP 9: REPORT COMPLETION
After completing the task, provide a clear report containing:
- What was implemented.
- Which files were created, edited, or deleted.
- What tests were performed.
- Whether the tests passed.
- Whether the changes were successfully pushed to GitHub.
- The GitHub commit reference.

If something could not be completed, explain the reason honestly.

---

## PERMANENT DEVELOPMENT RULES

These rules apply to every future JAMAL development request:

1. Follow this workflow for every task.
2. Inspect the repository before implementation.
3. Understand existing code before editing it.
4. Make only changes necessary for the request.
5. Preserve unrelated and unfinished work.
6. Avoid duplicate implementations.
7. Protect the project from destructive changes.
8. Test before committing and pushing.
9. Push completed and tested changes to GitHub when authorized.
10. Never claim that a task or test is complete when it is not.

**THE MOST IMPORTANT RULE:**

Every requested change must improve the JAMAL project without destroying existing work, breaking unrelated functionality, or introducing unnecessary problems.


## PERMANENT PAGE / SIDEBAR ARCHITECTURE

- Every page is responsible for requesting the shared sidebar component when it initializes.
- The shared sidebar is a reusable UI component only; it must never load, import, render, or own application pages.
- Page rendering, page dependencies, and page-to-page navigation are owned by the application/page controller, not by the sidebar.
- The sidebar may emit a navigation intent/event when a user selects an item; the active page controller handles that request and performs navigation.
- Keep sidebar initialization idempotent so repeated page initialization cannot create duplicate sidebars, event handlers, or overlays.


## PERMANENT NO-LOADING PAGE RULE

- Every application page must display its actual page structure immediately when selected.
- Page-to-page navigation must not trigger a full browser refresh.
- A page must never display a loading screen, loading message, spinner, or blank waiting screen.
- Page scripts and styles required for navigation must be available before the user selects a page; navigation must not wait for a per-click script or stylesheet download.
- Fetch database records and other remote data in the background after the page structure is displayed.
- A slow or failed data request must not prevent the page itself or other pages from opening.
- When data is unavailable, keep the page visible and show an inline empty state or clear inline error.
- Do not confuse application/database loading failures with internet connectivity failures unless connectivity has actually been tested.
- Apply this rule to every current and future JAMAL page, not only one module.


## PERMANENT NO-UNNECESSARY-CONFIRMATION RULE

- When the project owner sends a clear development demand, begin the required repository inspection and implementation directly.
- Do not ask whether the owner is sure, do not request confirmation to start, and do not ask for permission again for actions already included in the demand.
- The demand itself is the instruction and authorization to make the requested changes, test them, and commit/push them according to this workflow.
- Do not ask the owner to repeat information already available in the request, repository, or conversation context.
- Ask only if a critical requirement is genuinely ambiguous, an essential input is unavailable, or proceeding would risk an irreversible action outside the requested scope.
- Report the completed work and any genuine blocker after acting; do not replace action with a progress-only or confirmation question.


## PERMANENT 500MS RESPONSIVENESS RULE

- Every page shell and navigation action must become visible and usable within 500 milliseconds under normal client-device conditions.
- Never await Firebase, authentication, server, network, or other remote work before displaying a page or opening a user-selected workflow.
- Start remote reads and writes in the background; update the visible page when results arrive.
- Use already available browser data immediately where it is safe for the signed-in user; never expose another user's cached records.
- A slow or failed remote request must not freeze navigation, hide the page, or leave a blocking waiting screen.
- Show a useful empty state or inline error when records are not yet available; never show a loading screen, spinner, or loading message.
- The 500ms limit applies to local interface response, not to the completion time of an external network or database request.
