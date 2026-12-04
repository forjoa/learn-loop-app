# TODO — Learn Loop (mobile app)

- [ ] **Push notifications** (phase 2 of the "join a class" plan) — via `expo-notifications` + Expo's push service. Requires moving from Expo Go to a development build first: Expo Go dropped remote push support on Android as of SDK 53, so this isn't a pure code change. Not attempted (2026-10-03): needs a real device/EAS build to verify, can't be done blind from this session.

- [ ] **Session token in the URL path**: `GET /auth/me/:token` puts the token in request logs (Render, proxies). Move it to an `Authorization: Bearer` header — needs a coordinated change in the backend (`auth.route.ts`) and `hooks/useAuth.tsx`. Found 2026-12-04.
