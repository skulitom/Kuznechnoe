# Rules for agents working on this project

For **Tuesday Again** work, read the [story script](docs/story.md) (spoilers) alongside the [technical handover](docs/handover.md). Keep the playable scenes and their tests in sync when a discovery, consequence or route changes. The draft scenes are ideas for discussion.

## Work in small increments

- On a shared `main`, pull with `git pull --ff-only origin main` before starting and check for incoming commits between changes. When authorized to push, publish small verified commits regularly. If the remote advances, integrate its changes and recheck affected areas. Never force-push `main`.
- Keep `npm run dev` running for local edits. Run `npm test -- <suite>` for the affected feature or `npm run test:watch -- <suite>` while iterating. Use `npm test -- --list` for names.
- Use `npm test` for quick checks before a code push. Reserve `npm run test:all` for broad changes, releases and full verification. Build when checking production behavior or packaging. For browser changes, start with `python tools/test_site.py --smoke http://127.0.0.1:5177/` on the dev server, following the safeguards below.
- Run `npm run test:timing` separately on an idle machine for audio generation changes and before a release. This measures the CPU time of the cassette and water generators.

## Browser tests must leave the user's mouse and keyboard alone

Clicking the walk view asks for pointer lock. On Windows even headless Chrome then traps the real cursor, so a test can take the mouse away from the person using the computer.

- **Run browser tests in Anode when it is available.** It is a hidden Windows desktop with its own mouse and keyboard. Start the script with `seat_exec`, using an absolute `cwd`, follow it with `seat_job`, and release the desktop with `seat_lease` when finished. This covers `tools/test_site.py`, `tools/test_together.py`, `tools/verify_walk.py` and any script of your own that opens the game.
- **Always call `ignore_real_mouse(page)` from `tools/pointer.py` before `page.goto`,** in Anode too. Throwaway scripts outside the repository need it as much as the checked-in tests.
- Without Anode, run headless with `ignore_real_mouse`. Never open a test browser window on the user's own desktop. If Anode is installed but its desktop will not start, tell the user and use headless. Do not keep retrying, because each attempt signs in to Windows.
- If the user says the mouse or keyboard is acting up, stop your own browser runs first, then look for a page opened without the helper.

Tests that open no browser, such as `node --test tools/test_walk.mjs`, run in an ordinary shell.
