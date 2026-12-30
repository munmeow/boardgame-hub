# Online reliability — phase 1B: configurable turn limits

All five games now expose the turn-time setting at room creation and display it in the waiting room. The supported durations are 30, 45, 60, 90 and 120 seconds. All five default to unlimited (0); the server also uses unlimited when the create request omits the setting. In SPL unlimited rooms, human challenge decisions are unlimited too; timed rooms retain the 15-second challenge window. Existing rooms retain their saved choice (legacy rooms without a setting retain their previous policy).

The server is authoritative. For the shared seat games, a deadline covers all steps of the same turn, including Gemstone return/noble choices and Rail's second draw. Rail opening tickets share the same deadline. Mosaic's scoring animation has no deadline. On expiration the existing Normal bot handles the connected human's remaining turn; next turn the player regains control. No AI strategy is changed. Explicit departure and disconnected-seat grace remain independent (Abyss uses 60 seconds); a room with nobody connected pauses, and its clock restarts when a human returns. A disconnected seat is not timed out by the optional timer while offline; after reconnect, the shared absolute deadline may already have elapsed.

The server validates duration and rejects late human actions before applying them. Backend state remains authoritative; UI countdown is informational. The same clock component is reused across the three shared seat games. SPL and Abyss keep their existing timer UI and policies. Rail additionally allows the host to remove an expired disconnected seat from a waiting lobby, matching Mosaic and Gemstone.

Spectators and new persistent match storage are intentionally excluded by the user. Existing room/session recovery is not removed. No hosting or database changes are required.

Regression: `node --test apps/server/test/turn-clock.test.mjs` after building engine packages; the cross-game regression gate runs this suite.
