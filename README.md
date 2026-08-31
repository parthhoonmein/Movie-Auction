# Cinema Club Movie Auction — Multiplayer v2

This is the real-time Firebase version.

## What you get
- Individual players
- 120 points each
- Private room code
- Real-time bids
- Movie poster upload
- Countdown
- +5 second last-second extension
- Custom bids
- Automatic winner and point deduction
- Player balances
- Movie wins

## Setup
1. Create a Firebase project.
2. Register a Web App.
3. Create Realtime Database.
4. Paste the Firebase Web App config into `app.js`.
5. For a quick private test, use the supplied rules as Realtime Database rules.
6. Upload these files to a static host such as Firebase Hosting or GitHub Pages.

IMPORTANT: The included rules are intentionally open for testing and are NOT secure for a public production game. For a real event, add Firebase Authentication and restrictive security rules. Also, poster data is stored directly in the database in this starter, so keep images reasonably small.

## Host flow
Create room -> share room URL/code -> players join -> upload poster -> start -> players bid -> timer ends -> winner is deducted -> reset/start next movie.

## Important production note
The starter uses client-side game logic for rapid setup. For a serious competitive game, move winner settlement and bid validation to trusted server-side logic/Cloud Functions so a modified browser cannot cheat.
