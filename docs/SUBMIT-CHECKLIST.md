# Submission checklist (deadline: Dec 22, 2026, 12:00 PT = Dec 23, 1:30 AM IST)

Aim to submit by **Dec 20**.

## 1. Update the app to v3
```cmd
cd C:\Projects\rto-guard
npm install @forge/llm
forge lint
forge deploy
forge install --upgrade
```
v3 adds the `llm` module, which is a major version: the upgrade asks you to approve it. Choose the demo site (one-atlas-hovv) when asked.
After deploy, the CLI says whether the version is still eligible for Runs on Atlassian. Only mention that badge in Devpost if it says yes.

## 2. Push code to GitHub
```cmd
git init
git add .
git commit -m "RTO Guard: Jira + Rovo app for NDR/RTO handling"
git branch -M main
git remote add origin https://github.com/<your-username>/rto-guard.git
git push -u origin main
```
Check that `node_modules` is not pushed (it is in `.gitignore`).

## 3. Production deploy
```cmd
forge deploy -e production
forge install -e production
```

## 4. Installation link for judges
1. Open https://developer.atlassian.com/console/myapps/
2. Open **rto-guard** → **Distribution**.
3. Turn on sharing, fill in the required details (name, description, privacy/security answers).
4. Copy the **installation link** and test it on your demo site.

## 5. Demo video
- Follow `docs/VIDEO-SCRIPT.md`, under 5 minutes.
- Upload to YouTube as **Public**.

## 6. Devpost
- Open the Codegeist 2026 page → **My projects** → **Create project**.
- Copy text from `docs/DEVPOST.md`.
- Category: **Apps for Specialized Industries**. Bonus: **Best Agents**.
- Add: installation link, YouTube link, GitHub link, screenshots (Shipments, Review modal, Dashboard, Rovo chat).
- Paste `docs/JUDGES.md` into the testing instructions field.
- Submit.
