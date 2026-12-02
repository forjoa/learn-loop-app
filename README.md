# Learn Loop — mobile app

[![CI](https://github.com/forjoa/learn-loop-app/actions/workflows/ci.yml/badge.svg)](https://github.com/forjoa/learn-loop-app/actions/workflows/ci.yml)

The iOS and Android app of **Learn Loop**, a learning platform where people join topics, share content,
chat and practise with AI-generated exams. Built with **Expo Router (SDK 57)** and React Native,
with native tabs and an iOS "Liquid Glass" look.

Related repos: [web frontend](https://github.com/forjoa/learn-loop) · [backend](https://github.com/forjoa/learn-loop-backend)

## Features

- Email auth with tokens kept in `expo-secure-store`
- Home feed of topics, topic detail and posts with images (Cloudinary uploads)
- Join a topic from a shared link (`/join/[topicId]`), which also works on the web so invitees don't need the app
- Chats tab and a notifications tab with a badge count
- AI-generated practice exams for a topic, produced by the backend
- Profile management, including account deletion
- Native tabs (`expo-router/unstable-native-tabs`) and `expo-glass-effect` with a blur fallback

## Getting started

Requirements: Node.js 20+ and the Expo Go app (or an emulator).

```bash
npm install
cp .env.example .env     # point EXPO_PUBLIC_API_URL to the backend
npm start                # scan the QR code with Expo Go
```

| Variable | Purpose |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Base URL of the Learn Loop backend |
| `EXPO_PUBLIC_CLOUD_NAME` | Cloudinary cloud name for image uploads |
| `EXPO_PUBLIC_CLOUDINARY_ENDPOINT` | Cloudinary upload endpoint |
| `EXPO_PUBLIC_CLOUDINARY_API_KEY` | Cloudinary public API key |

## Project structure

```
app/          Expo Router routes: (auth), (tabs)/(home|chats|notifications|profile), join/[topicId]
components/   UI kit (glass surfaces, bottom sheet, buttons) and forms
contexts/     Tab bar and search state
hooks/        useAuth, useNotificationCount
lib/          API helpers, environment, shared interfaces
```

## Quality checks

```bash
npx tsc --noEmit   # types (typed routes included)
npm run lint       # expo lint
npm test           # Jest + jest-expo + Testing Library
```

CI runs all of the above plus `expo-doctor` and a web export on every push and pull request.
Project conventions and hard-won native gotchas live in [AGENTS.md](./AGENTS.md).
