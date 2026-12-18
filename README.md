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

## Configure appointment email

The form sends a request email to `brighamparks@gmail.com` through the [Resend email API](https://resend.com/). It does not access Google Calendar. Visitors are told that a request awaits your approval, and the email states that availability was not checked.

1. Set up a Resend account and verify a sending domain/address there.
2. Create a private `.env` file in this folder, using `.env.example` as a guide.
3. Set `RESEND_API_KEY` to your Resend API key and `RESEND_FROM` to the sender address that Resend verified, for example `Website requests <appointments@yourdomain.com>`.
4. Restart `npm start` after changing `.env`.

Keep `.env` private; it is ignored by Git and the local server does not serve it. Never add the key to browser JavaScript or commit it. The form uses a hidden honeypot field, server-side validation, and a basic per-IP request limit. Configure HTTPS and suitable rate limiting if you deploy the server publicly. The local server binds to `127.0.0.1` only.

Appointment slots run every 30 minutes from 7:00 a.m. through 8:30 p.m. Mountain Time (`America/Denver`); each request is for 30 minutes. Email delivery is unavailable until the Resend variables are configured.
