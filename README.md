# NoteNinja

Changes based on main at d4fe9ee2058b3e96903e3d42f4664ad9d9886026.

## Run locally

Use Node.js 24 and a running MongoDB instance on 127.0.0.1 port 27017.
Run the following in separate terminals from the repository root.

```sh
cd backend
npm ci
npm test
npm start
```

```sh
cd frontend
npm ci
npm run lint
npm run build
npm run dev
```

Open the URL printed by Vite. The API defaults to port 5000. Tests use a unique disposable database on local MongoDB. Without JWT_SECRET, local sessions expire at server restart.

## Deployment

1. Configure Render with root backend, build command npm ci, start command npm start, NODE_ENV=production, MONGODB_URI and a persistent private JWT_SECRET. Keep the existing secret if already configured securely. Changing it signs users out. Generate a new secret if needed with node -e "console.log(require('crypto').randomBytes(32).toString('hex'))". Store it only in backend environment settings.
2. Configure Netlify with base frontend, build npm run build, publish dist relative to that base, and VITE_API_URL=https://noteninja-backend.onrender.com/api for the existing API. Override the URL for a different deployment.
3. Deploy the API and verify database startup before deploying the frontend. Check signup, login, note editing, file upload and download, and refresh a nested route on the live site.

The API now waits for MongoDB and fails startup on connection failure. Check the database URI and network access in Render logs if this occurs. The unused Premium navigation link was removed because the source has no pricing page.
