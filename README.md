# Brickadia — classic-era community game platform

An independent, original game community inspired by the look and feel of mid-2010s browser game sites. It is not affiliated with Roblox.

## Deploy
1. Push this repository to GitHub.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Select this repository and deploy. No build command is needed; publish directory is `.`.

## Backend
Supabase project: `funblok-multiplayer` (EU West).
Email/password authentication uses Supabase Auth. The browser uses only the public publishable key; never put a service-role key in frontend code.

The database migrations create profile bootstrap, badges and owner-controlled staff functions. The owner account is granted when `thecheekytmonkey@gmail.com` signs up. Confirm email if Supabase email confirmation is enabled, then sign in.

## Current scope
Working foundation: email sign-up/login, profile creation, published-game catalogue, game drafts, badge catalogue, earned-badge display, owner staff appointment/removal, badge creation and badge awards. Full 3D game engine, multiplayer runtime, avatar editor and creator Studio are future milestones.
