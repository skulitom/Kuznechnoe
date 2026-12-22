# Rules for agents working on this project

## Browser tests must leave the user's mouse and keyboard alone

Clicking the walk view asks for pointer lock. On Windows even headless Chrome then traps the real cursor, so a test can take the mouse away from the person using the computer.

- **Run browser tests in Anode when it is available.** It is a hidden Windows desktop with its own mouse and keyboard. Start the script with `seat_exec`, using an absolute `cwd`, follow it with `seat_job`, and release the desktop with `seat_lease` when finished. This covers `tools/test_site.py`, `tools/test_together.py`, `tools/verify_walk.py` and any script of your own that opens the game.
- **Always call `ignore_real_mouse(page)` from `tools/pointer.py` before `page.goto`,** in Anode too. Throwaway scripts outside the repository need it as much as the checked-in tests.
- Without Anode, run headless with `ignore_real_mouse`. Never open a test browser window on the user's own desktop. If Anode is installed but its desktop will not start, tell the user and use headless. Do not keep retrying, because each attempt signs in to Windows.
- If the user says the mouse or keyboard is acting up, stop your own browser runs first, then look for a page opened without the helper.

Tests that open no browser, such as `node --test tools/test_walk.mjs`, run in an ordinary shell.
