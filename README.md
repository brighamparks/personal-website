# Personal website

An editable, responsive profile site built with plain HTML, CSS, and browser JavaScript. The visual style uses a quiet grayscale palette and editorial typography. The résumé link points to the supplied `Résumé 12-1-26.docx` file.

## Run locally

1. Install Node.js 18 or newer.
2. From this folder, run `npm start`.
3. Open <http://127.0.0.1:8000>.

The server uses only Node's built-in modules. It also hosts the appointment request endpoint.

## Update your profile

- Edit the profile copy and academic details in `index.html` as your work and interests change.
- The résumé link is near the top of `index.html`. If you replace the document, update its URL in both résumé links.
- The About section uses the supplied `2926 edit B&W small.jpg` photo. To replace it, update the image `src` in the `.portrait` figure in `index.html` and revise its alt text.

## Add projects

Edit `projects.json` and add one object per project:

```json
[
  {
    "title": "Project title",
    "url": "https://example.com/project",
    "image": "assets/project-preview.jpg",
    "imageAlt": "A brief description of the project homepage"
  }
]
```

Place preview images in `assets/`. Projects render as linked visual cards; an empty list shows a neutral message.

## Update your bookshelf

Add books to `books.json`. Each entry can include a title, author, short summary, and cover image path:

```json
[
  {
    "title": "Book title",
    "author": "Author name",
    "summary": "A short description of the book.",
    "cover": "assets/book-cover.jpg"
  }
]
```

Place cover images in `assets/`. The Bookshelf section renders a cover placeholder when a cover image is not provided.

## Connect Google Calendar availability

The appointment form checks Google Calendar free/busy information for the selected date and displays only open 30-minute slots. It checks the selected slot again when the form is submitted, but it does not create a calendar event or confirm the appointment. Requests still await your approval.

1. In Google Cloud Console, create a project, enable the Google Calendar API, and configure the OAuth consent screen for your account.
2. Create a Web application OAuth client. Add `https://developers.google.com/oauthplayground` as an authorized redirect URI.
3. In [Google OAuth Playground](https://developers.google.com/oauthplayground), open settings and enable **Use your own OAuth credentials**, then enter the client ID and secret.
4. Request the scope `https://www.googleapis.com/auth/calendar.events.freebusy`, authorize your Google account, and exchange the code for tokens. Copy the refresh token.
5. Put `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `GOOGLE_REFRESH_TOKEN` in the private `.env` file. Set `GOOGLE_CALENDAR_ID` to `primary` or the calendar ID you want checked, then restart the server.

The refresh token and client secret must remain private. Do not add them to browser code, commit them, or send them in chat. If your OAuth consent screen is in Testing mode, Google may expire refresh tokens after seven days.

## Configure appointment email

The form sends a request email to `brighamparks@gmail.com` through the [Resend email API](https://resend.com/).

1. Set up a Resend account and verify a sending domain/address there.
2. Add `RESEND_API_KEY` and `RESEND_FROM` to the private `.env` file, using `.env.example` as a guide.
3. Restart `npm start` after changing `.env`.

Keep `.env` private; it is ignored by Git and the local server does not serve it. Never add secrets to browser JavaScript or commit them. The form uses a hidden honeypot field, server-side validation, and a basic per-IP request limit. Configure HTTPS and suitable rate limiting if you deploy the server publicly. The local server binds to `127.0.0.1` only.

GitHub Pages can serve the static website files but cannot run `server.mjs`. To enable calendar checks on the public site, deploy this Node server to a Node-capable host, set its environment variables there, and route the website’s `/api/` requests to it.

Appointment slots run every 30 minutes from 7:00 a.m. through 8:30 p.m. Mountain Time (`America/Denver`); each request is for 30 minutes. Email delivery is unavailable until the Resend variables are configured.
