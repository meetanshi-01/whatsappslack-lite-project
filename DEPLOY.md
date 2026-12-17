# Deploy on Vercel (5 minutes)

1. Push this project to GitHub (the `.gitignore` already keeps `node_modules` and `dist` out).
2. vercel.com → Continue with GitHub → Add New → Project → Import your repo.
3. Project Name = the name you want in the link (e.g. `chatbuzz` → chatbuzz.vercel.app).
4. Leave everything else as it is (Vercel reads `vercel.json`) → Deploy.

Update later: `git add . && git commit -m "update" && git push` (Vercel redeploys automatically).

Run locally: `npm install` then `npm run dev` → http://localhost:5173
