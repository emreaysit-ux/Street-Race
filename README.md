# Backstreet Grand Prix

A 3D street racing game with its own online server. Friends join from a link, with no account.

## Put it on Render

1. Create a new repository on GitHub and upload every file in this folder to it.
2. In Render, choose New, then Web Service, and pick that repository.
3. Use these settings:
   - Build command: `npm install`
   - Start command: `npm start`
4. Press Deploy. When it says Live, open the address Render gives you.

Run one instance only. Rooms live in the server's memory, so players on two instances would not see each other.

## Update it

Upload the changed files to the same repository. Render deploys again by itself. Players in a race are disconnected while it restarts.

## Run it on a computer

`npm install`, then `npm start`, then open http://localhost:3000
