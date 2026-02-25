# Firebase Setup Guide

## Step 1 — Enable Email/Password Authentication

1. Open https://console.firebase.google.com
2. Select your project **education-3ee7d**
3. Left sidebar → **Authentication** → **Get started**
4. Click the **Sign-in method** tab
5. Enable **Email/Password** → Save

---

## Step 2 — Create the Admin account

1. Still in Authentication, click the **Users** tab
2. Click **Add user**
3. Enter your Gmail (or any email) and a password
4. Click **Add user**

That email + password is what you type on the **Admin Portal** login screen.
You can create multiple admin accounts here if needed.

---

## Step 3 — Install dependencies and run

```bash
cd eduresult
npm install        # installs React + Firebase SDK
npm start          # opens http://localhost:3000
```

---

## How it works

| Portal  | What the user types               | Firebase account         |
|---------|-----------------------------------|--------------------------|
| Admin   | Gmail + password (from Step 2)    | Real account in Firebase |
| Teacher | Numeric PIN (set by admin in app) | Auto-created on first login as teacher-<id>@eduresult.internal |

- Sessions persist across page refreshes (Firebase handles this automatically)
- A gold spinner splash screen appears while Firebase restores the session
- Teacher accounts are created automatically the first time each teacher logs in

---

## Changing the Admin email / password

To change your admin credentials, go to:
Firebase Console → Authentication → Users → click the user → edit

---

## Security rules (optional, recommended for production)

In Firebase Console → Authentication → Settings → Authorized domains,
add your production domain to restrict sign-ins.
