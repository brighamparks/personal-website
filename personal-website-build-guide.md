# Personal Website Build Guide

Use this guide to build a personal professional website in the current VS Code workspace. First inspect the existing project and the files I add to the workspace, then implement the site in the existing framework and style conventions where possible. Do not replace or overwrite my source assets.

## Goal

Create a polished, responsive personal website with an academic, minimal editorial feel. The visual direction is inspired by [christopherkrewson.com](https://www.christopherkrewson.com/), but the site should have its own layout and identity rather than copying that site.

Use a restrained black, white, and grayscale palette, strong typography, generous whitespace, and clear navigation. The site should feel professional and readable on desktop and mobile.

## Navigation and pages

Provide these clickable navigation items:

- **Home**: A concise professional introduction. Use my name, title, and biography from any source material I provide. If those details are not present, create clearly marked editable placeholders rather than inventing them.
- **About**: A page or section for my background and professional interests. Use my supplied source material and photo if available.
- **Projects**: A page or section that is ready for me to add projects over time.
- **Schedule An Appointment**: A request form described below.
- **Résumé**: A clearly labeled link that downloads or opens the résumé file I provide. Keep the original filename if practical and make the target easy to update if I replace the file.

Use the photo and résumé I place in the workspace. Inspect available assets and choose appropriate files; do not create substitute personal details or imagery.

## Appointment requests

Visitors should submit a request for a 30-minute appointment. Requests are not confirmed automatically; I will review each email and manually add approved appointments to my Google Calendar.

The form should collect:

- Visitor name
- Visitor email address
- Requested date
- Requested start time
- Short note

Offer appointment start times every 30 minutes, every day of the week, from 7:00 a.m. through 8:30 p.m. in Mountain Time (`America/Denver`). Each appointment lasts 30 minutes, so the final available slot ends at 9:00 p.m. Show the time zone beside the date/time fields and in the request email. Use `America/Denver` so displayed times follow Mountain Time daylight-saving changes.

Send each submitted request to **brighamparks@gmail.com**. The confirmation shown to the visitor must say the request was sent and is awaiting approval; do not describe it as a booked or confirmed appointment. The email should include all submitted details and make the requested date and time easy to identify.

Use a secure server-side email sending method or a reputable form service. Keep provider credentials in environment variables or the service's secure configuration; never put secrets in browser code. Document any required environment variables and setup steps. Do not connect to or modify my Google Calendar: I will add approved appointments manually. Since the calendar is not checked automatically, do not claim that requested times are verified as free.

Include accessible labels, clear validation, useful error messages, and a success state. Protect the form against common spam submissions using a lightweight method appropriate to the existing stack.

## Projects

Create a Projects tab/page or section with a clean empty state explaining that projects will be added. Make future entries straightforward to add, preferably through a small content data file or another simple method that fits the existing project.

Each project entry should support:

- Website or project title
- Link to the project
- Homepage preview image

Display projects as visual cards with the title, preview, and a link that opens the project. Use supplied preview images when available. If none are present yet, use a neutral, intentional empty state rather than unrelated stock imagery. Do not build a separate admin dashboard or add sample projects.

## Implementation guidance

- Inspect the existing files, framework, and available assets before making changes.
- Keep the site responsive and keyboard accessible, with visible focus states, semantic headings, and adequate text contrast.
- Use the simplest implementation that fits the existing stack. Avoid adding unnecessary dependencies.
- Keep content and project entries easy for me to edit later.
- Do not invent my name, credentials, work history, project list, or biography.
- Include a short README section describing how to run the site, where to replace the photo and résumé, how to add a project, and how to configure appointment email delivery.

## Completion criteria

- The navigation reaches the Home, About, Projects, appointment request, and résumé destinations.
- The site follows the black-and-white academic editorial direction and works on mobile and desktop.
- The résumé link uses my supplied file, and the About area can display my supplied photo.
- The Projects destination is ready for me to add titled, linked projects with homepage previews.
- Appointment requests collect the specified information, offer the defined 30-minute slots in `America/Denver`, and are emailed to `brighamparks@gmail.com`.
- The visitor is told that an appointment is only a request until I approve it; no automatic Google Calendar booking is performed.
- Any external email service setup requirements are documented clearly without exposing credentials.
