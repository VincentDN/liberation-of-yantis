# G51: Keyboard and reduced motion on the new screens

Lane: core. Size: M. Branch: `neon/g51-keyboard-motion-new`. After: G48, G49. Rules: [RULES.md](../RULES.md), read them first.

Every control must be reachable by keyboard with a visible flat green dot, and with "reduce motion" set in the system nothing slides or pulses.

**Do:** add the screens of G48 and G49 to `test-loya-keyboard.mjs` and `test-loya-reduced-motion.mjs`: open by keyboard, go round with Tab, choose with
Enter, close with Escape, focus goes back. Escape in a raid pauses it; the raid clock must stand still while paused.

**Files you may change:** those two tests in `tools/dev/efc/`. Faults go in the card's status with the file at fault.
