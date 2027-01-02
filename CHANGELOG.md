# Changelog

## 0.4.1 - 2027-01-02

- Trip: a reset button (press twice), and a new trip by itself after 30 minutes or 4 hours of standing, or never.
  Before, it only went back to zero when the head unit restarted, and not when it came back from sleep.
- With the head unit off, or the car locked and left, the app takes its picture off the HUD, closes its connection to
  the renderer and stops reading. It starts again by itself.
- The welcome page shows again after the head unit slept, not only after a restart.

## 0.4.0 - 2026-12-27

- New name, **Ted HUD** (id `ted_hud`), and a new icon. The earlier `zh_hudlyrics` is a separate app: uninstall it.
- Layout page: position (10 px steps), size (60-150 %) and layer (normal, on top, at the bottom), shown live on the HUD.
- Settings page worked by touch, for cars where the kit's Settings tab isn't shown.
- Fixed: garbled Chinese in the bar at the bottom of the centre screen.
- All letters are now made from Noto Sans CJK TC (SIL OFL 1.1).

## 0.3.2

- Lyrics from the now-playing title; tyre, temperature and trip pages; welcome page; tyre and temperature reminders.
