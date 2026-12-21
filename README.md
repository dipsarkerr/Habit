# Daynote — Quick Notes

A small notes app built with React and Vite. Create, edit, search, favorite, and delete notes. Your notes are saved in this browser with LocalStorage.

## Accounts and appearance

Use **Sign up** to create a local account or **Log in** to return to it. Select the profile picture to edit your display name, bio, and picture, or choose the Sage, Dark, Lavender, or Ocean theme. Each account has its own notes. Guest notes remain available when logged out.

Accounts and notes live in the current browser. Passwords are hashed locally using PBKDF2. This browser-only demo has no server, password recovery, or cross-device sync. Clearing browser storage removes the data.

## Run locally

```bash
npm install
npm run dev
```

Open the local address printed by Vite. Notes stay in the browser and device where you created them.

## Built with

- React
- Vite
- CSS
- Browser LocalStorage
