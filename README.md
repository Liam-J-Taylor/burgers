# Burgers Ranked

## Set up (once)
1. On github.com, create a **public** repository, for example `burgers`.
2. Upload everything in this folder, keeping the folders as they are. The easiest way is
   GitHub Desktop (free): clone the empty repository, copy the files in, commit, push.
   The `.github` folder is hidden on Mac (press Cmd+Shift+. to see it) and must be included.
   Or from a terminal inside this folder:

       git init -b main
       git add .
       git commit -m "First version"
       git remote add origin https://github.com/YOUR-USERNAME/burgers.git
       git push -u origin main

3. In the repository: **Settings → Pages → Source: GitHub Actions**.
4. Open the **Actions** tab. If the first run failed because step 3 was not done yet,
   open it and choose **Re-run all jobs**.

Your site: `https://YOUR-USERNAME.github.io/burgers/`
Admin page: add `admin.html` to the end.

## Create your admin token
GitHub → your photo → Settings → Developer settings → Personal access tokens →
**Fine-grained tokens** → Generate new token.

- Repository access: **Only select repositories** → this one
- Permissions → Repository → **Contents: Read and write** (nothing else)
- Pick an expiry date. When it runs out, make a new one.

Paste it into the admin page. Save it in a password manager. Never put it in a file in the repository.
The admin page is public, but it can change nothing without the token.

## Submissions
Get a free access key at https://web3forms.com (it is emailed to you), then paste it into
**Submission form** on the admin page. This key is meant to be public.

## Editing your process page
Use **Process page** on the admin page, or edit `process.html` between the
`PROCESS START` and `PROCESS END` comments.

## Files
    index.html           rankings
    process.html         how you rank
    submit.html          suggestions
    features.html        highlights
    admin.html           sign in and edit
    css/style.css        colours, fonts, spacing (variables at the top)
    js/                  page behaviour
    data/burgers.csv     one row per burger
    data/site.json       form key
    photos/              burger photos, named in the CSV
    scripts/validate.py  checks the data before publishing
    .github/workflows/   publishes on every change

Rank is not stored. It is worked out from your scores every time the page loads.

## Preview on your computer
    python3 -m http.server
Then open http://localhost:8000

If you edit files on your computer after using the admin page, run `git pull` first.
