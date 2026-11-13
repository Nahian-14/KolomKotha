# Setting up MongoDB and Firebase

Follow these steps in order. You only need to do them once. **Everything here is free and needs no card.**
The database (MongoDB Atlas) also stores the book files and images, so you do not need Firebase Storage.

You will fill in a file called `.env.local` (copy `.env.example` to `.env.local`). Never share that file or
upload it to GitHub.

---

## 1. MongoDB Atlas (the database)

1. Go to <https://www.mongodb.com/cloud/atlas> and create a free account.
2. Create a **free (M0) cluster**. Pick a region close to your readers (e.g. Singapore or Mumbai).
3. **Database Access → Add New Database User.** Choose a username and a long password
   (letters and numbers only avoids trouble). Give it "Read and write to any database".
4. **Network Access → Add IP Address.** For development click "Allow access from anywhere" (`0.0.0.0/0`).
   (Vercel uses changing IP addresses, so this is also what you need once the site is live.)
5. **Database → Connect → Drivers.** Copy the connection string. It looks like
   `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/`.
6. Put your password in place of `PASSWORD`, and add the database name `kolomkotha` before the `?`:

   ```
   MONGODB_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/kolomkotha?retryWrites=true&w=majority
   ```

   If the password has special characters (`@ : / ? #`), URL-encode them (or just choose a simpler password).

The site creates all its collections and indexes by itself on first use.

> If you ever pasted this password into a chat or message, change it in Atlas (Database Access → Edit) and
> update `.env.local`.

---

## 2. Firebase (login only)

### 2.1 Create the project
1. Go to <https://console.firebase.google.com> → **Add project**. Name it e.g. `kolomkotha`.
   Google Analytics is not needed.

### 2.2 Turn on sign-in
1. **Build → Authentication → Get started.**
2. **Sign-in method:** enable **Email/Password** and **Google**.
3. **Settings → Authorized domains:** `localhost` is already there. When you deploy, add your real domain
   (and your `*.vercel.app` address).
4. (Optional) **Templates:** change the wording and language of the verification / password-reset emails.

### 2.3 Register the web app (public keys)
1. **Project settings (gear icon) → General → Your apps → Web (`</>`).** Give it a nickname, register.
2. Copy these values from the config shown into `.env.local`:

   ```
   NEXT_PUBLIC_FIREBASE_API_KEY=...
   NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
   NEXT_PUBLIC_FIREBASE_PROJECT_ID=...
   NEXT_PUBLIC_FIREBASE_APP_ID=...
   ```

   These are public by design, so it is fine that the browser sees them.

### 2.4 Create the server key (SECRET)
1. **Project settings → Service accounts → Generate new private key.** A `.json` file downloads.
2. Copy three values from it into `.env.local`:

   ```
   FIREBASE_PROJECT_ID=<project_id>
   FIREBASE_CLIENT_EMAIL=<client_email>
   FIREBASE_PRIVATE_KEY="<private_key>"
   ```

   Keep the quotation marks around the private key and keep the `\n` characters exactly as in the file.
3. **Do not commit or share that JSON file.** Store it somewhere private.

> Firebase is used **only for sign-in** (Authentication). Do not enable Storage; you do not need it.

---

## 3. Remaining values

```
NEXT_PUBLIC_APP_URL=http://localhost:3000        # your real https address once deployed
AUTH_SECRET=<a long random string>               # e.g. run: openssl rand -base64 32
ADMIN_BOOTSTRAP_EMAIL=<the owner's email>        # the ONE email that becomes administrator
```

`ADMIN_BOOTSTRAP_EMAIL`: when someone signs in with exactly this **verified** email address, the site makes
them the administrator. Nobody else can become admin.

---

## 4. Run it locally

```bash
npm install
cp .env.example .env.local     # Windows: copy .env.example .env.local   (then fill it in)
npm run dev                    # http://localhost:3000
```

Optional: `npm run seed` adds clearly-labelled **placeholder** books/author/articles so you can see the design;
`npm run seed:clear` removes every placeholder again. Real content you add yourself is never touched.

### First admin sign-in
1. Open <http://localhost:3000/en/register> and register with the `ADMIN_BOOTSTRAP_EMAIL` address.
   Firebase sends a verification email. Click the link in it.
2. Open <http://localhost:3000/admin/login> and sign in. You are now the admin.

### Adding the real content (everything is in /admin)
- **Author profile:** name, photo, biography, timeline, awards… Empty sections stay hidden on the public site.
- **Categories → Books:** add a book with Bengali and English text, price in taka, cover image and the EPUB
  file. Set Status to *Published* when ready. Images can be up to 3 MB and EPUB files up to 30 MB.
  Files are stored in your MongoDB database; the free Atlas plan holds 512 MB in total, and the dashboard
  shows how much of it your files use (a typical EPUB is 1–5 MB, so that is room for dozens of books).
- **Settings:** your bKash / Nagad numbers and payment instructions (readers see these after ordering),
  contact email, social links, download limit.

---

## 5. How a sale works (manual orders)

1. Reader opens a book and clicks **Order**. They get an order number like `KK-AB12CD`
   and see your payment instructions.
2. They pay by bKash / Nagad / bank and enter the **transaction ID** and sender number on the order page.
3. You see it in **Admin → Orders** (the menu shows a count of payments to verify). Check the transaction in
   your own bKash/Nagad/bank, then press **Confirm payment & unlock book**.
4. The book appears in the reader's **Library**. They can read it online (full EPUB reader: contents, font
   size, themes, bookmarks, highlights, remembers the page) or download it.
5. Mistakes: **Cancel**, or **Refund & revoke access** (refund the money yourself). **Customers → a customer**
   lets you give or remove access to any book by hand.

Notes: the site does not send emails about orders (Firebase only sends sign-in emails), so check the
Orders page regularly. An EPUB cannot be made copy-proof: the protection stops casual sharing, not a
determined person.

---

## 6. Deploy to Vercel

1. Push the project to GitHub (check `.env.local` is **not** included: it is listed in `.gitignore`).
2. In Vercel: **Add New → Project →** pick the repository.
3. **Settings → Environment Variables:** add every variable from your `.env.local`.
   For `FIREBASE_PRIVATE_KEY`, paste the whole key including the `-----BEGIN…` and `…END-----` lines
   (Vercel handles real line breaks, and `\n` sequences also work).
   Set `NEXT_PUBLIC_APP_URL` to your real address.
4. Deploy. Then add the live domain to **Firebase → Authentication → Settings → Authorized domains**.

---

## 7. Live test checklist

Do these once after setup (I could not test the Firebase and Atlas connections from my side):

- [ ] Register a normal reader account, verify the email, sign in, sign out.
- [ ] Sign in with Google.
- [ ] "Forgot password" email arrives and works.
- [ ] Register with the admin email → `/admin` opens. A normal reader gets a "not found" page at `/admin`.
- [ ] In Admin, upload a cover image: it shows in the form and on the book page.
- [ ] Upload a real EPUB (try one over 5 MB) and save: no error. A non-EPUB renamed to `.epub` is rejected.
- [ ] On the live site (Vercel), repeat one upload to confirm large files work there too.
- [ ] As a reader: order the book → submit a fake transaction ID → as admin confirm → book is in Library.
- [ ] Open the book in the reader; change font/theme; add a bookmark and a highlight; reload; the page,
      bookmark and highlight are remembered.
- [ ] Click Download: the file downloads. Open the download link in a private window (not signed in): it should fail.
- [ ] Refund the order as admin: the reader loses access.
- [ ] Send a message on the Contact page → it appears in Admin → Messages.
- [ ] Open the site on a phone.
- [ ] Before going live: **rotate any password or key you ever pasted into a chat**.

## 8. Troubleshooting

| Problem | Fix |
|---|---|
| "Database not connected" in Admin | `MONGODB_URI` is missing or wrong; check the Atlas user/password and Network Access. |
| Login popup closes / "unauthorized domain" | Add the domain in Firebase → Authentication → Settings → Authorized domains. |
| "Firebase is not configured" on the sign-in page | The `NEXT_PUBLIC_FIREBASE_*` values are missing; restart `npm run dev` after editing `.env.local`. |
| Upload fails | You must be signed in as the admin. Images max 3 MB, EPUB max 30 MB. Check the Atlas storage is not full (dashboard shows usage). |
| `Invalid PEM` / private key error | `FIREBASE_PRIVATE_KEY` lost its quotes or `\n` sequences; paste it again exactly. |
| Admin sign-in says not allowed | The email must be verified and equal to `ADMIN_BOOTSTRAP_EMAIL`. |
