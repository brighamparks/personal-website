const timeSelect = document.getElementById('appointment-time');
const dateInput = document.getElementById('appointment-date');
const requestForm = document.getElementById('appointment-form');
const formMessage = document.getElementById('form-message');
const availabilityMessage = document.getElementById('availability-message');
const submitButton = requestForm.querySelector('button[type="submit"]');
let availabilityRequest = 0;
let availabilityCheckedDate = '';
const revealObserver = 'IntersectionObserver' in window
  ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.12, rootMargin: '0px 0px -32px 0px' })
  : null;

function observeReveal(element) {
  if (!revealObserver) return;
  element.classList.add('reveal-item');
  revealObserver.observe(element);
}

function mountainDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const part = key => parts.find(item => item.type === key).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function resetTimeOptions(label = 'Choose a date first') {
  timeSelect.replaceChildren(new Option(label, ''));
  timeSelect.disabled = true;
}

function renderAvailableTimes(times) {
  timeSelect.replaceChildren(new Option(times.length ? 'Choose an open time' : 'No open times', ''));
  for (const value of times) {
    if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) continue;
    const [hour, minute] = value.split(':').map(Number);
    const label = `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
    timeSelect.append(new Option(label, value));
  }
  timeSelect.disabled = times.length === 0;
}

async function loadAvailability() {
  const date = dateInput.value;
  const requestId = ++availabilityRequest;
  availabilityCheckedDate = '';
  resetTimeOptions(date ? 'Checking availability…' : 'Choose a date first');
  availabilityMessage.textContent = '';
  availabilityMessage.classList.remove('is-error');
  if (!date) return;

  availabilityMessage.textContent = 'Checking Google Calendar…';
  try {
    const response = await fetch(`/api/availability?date=${encodeURIComponent(date)}`, { cache: 'no-store' });
    const result = await response.json().catch(() => ({}));
    if (requestId !== availabilityRequest) return;
    if (!response.ok) throw new Error(result.error || 'Calendar availability could not be checked.');
    const times = Array.isArray(result.availableTimes) ? result.availableTimes : [];
    renderAvailableTimes(times);
    availabilityCheckedDate = date;
    availabilityMessage.textContent = times.length
      ? 'Availability checked. Choose an open 30-minute time.'
      : 'There are no open 30-minute times on this date.';
  } catch (error) {
    if (requestId !== availabilityRequest) return;
    resetTimeOptions('Availability unavailable');
    availabilityMessage.textContent = error.message || 'Calendar availability could not be checked. Please try again.';
    availabilityMessage.classList.add('is-error');
  }
}

function showMessage(message, isError = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle('is-error', isError);
  formMessage.classList.add('is-visible');
}

function renderProjects(projects) {
  const container = document.getElementById('project-list');
  if (!Array.isArray(projects) || projects.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Projects will appear here as they are added.';
    container.append(empty);
    return;
  }

  for (const project of projects) {
    if (!project || typeof project.title !== 'string' || typeof project.url !== 'string') continue;
    let url;
    try { url = new URL(project.url); } catch { continue; }
    if (!['https:', 'http:'].includes(url.protocol)) continue;

    const card = document.createElement('a');
    card.className = 'project-card';
    card.href = url.href;
    card.target = '_blank';
    card.rel = 'noopener noreferrer';
    card.setAttribute('aria-label', `${project.title} (opens in a new tab)`);

    const preview = document.createElement('div');
    preview.className = 'project-preview';
    if (typeof project.image === 'string' && project.image.trim()) {
      const image = document.createElement('img');
      image.src = project.image;
      image.alt = project.imageAlt || `${project.title} homepage preview`;
      image.loading = 'lazy';
      preview.append(image);
    } else {
      const placeholder = document.createElement('span');
      placeholder.className = 'project-preview-placeholder';
      placeholder.textContent = 'PROJECT PREVIEW';
      preview.append(placeholder);
    }

    const title = document.createElement('span');
    title.className = 'project-title';
    const label = document.createElement('span');
    label.textContent = project.title;
    const arrow = document.createElement('span');
    arrow.className = 'project-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    title.append(label, arrow);
    card.append(preview, title);
    container.append(card);
    observeReveal(card);
  }
  if (!container.childElementCount) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Projects will appear here as they are added.';
    container.append(empty);
  }
}

function renderBooks(books) {
  const container = document.getElementById('book-list');
  if (!Array.isArray(books) || books.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Books I’m reading will appear here.';
    container.append(empty);
    return;
  }

  for (const book of books) {
    if (!book || typeof book.title !== 'string' || typeof book.summary !== 'string') continue;

    const card = document.createElement('article');
    card.className = 'book-card';
    const cover = document.createElement('div');
    cover.className = 'book-cover';
    if (typeof book.cover === 'string' && book.cover.trim()) {
      const image = document.createElement('img');
      image.src = book.cover;
      image.alt = `${book.title} cover`;
      image.loading = 'lazy';
      image.addEventListener('error', () => {
        image.remove();
        const placeholder = document.createElement('span');
        placeholder.className = 'book-cover-placeholder';
        placeholder.textContent = 'COVER PHOTO';
        cover.append(placeholder);
      }, { once: true });
      cover.append(image);
    } else {
      const placeholder = document.createElement('span');
      placeholder.className = 'book-cover-placeholder';
      placeholder.textContent = 'COVER PHOTO';
      cover.append(placeholder);
    }

    const details = document.createElement('div');
    details.className = 'book-details';
    const title = document.createElement('h3');
    title.className = 'book-title';
    title.textContent = book.title;
    details.append(title);
    if (typeof book.author === 'string' && book.author.trim()) {
      const author = document.createElement('p');
      author.className = 'book-author';
      author.textContent = book.author;
      details.append(author);
    }
    const summary = document.createElement('p');
    summary.className = 'book-summary';
    summary.textContent = book.summary;
    details.append(summary);
    card.append(cover, details);
    container.append(card);
    observeReveal(card);
  }

  if (!container.childElementCount) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Books I’m reading will appear here.';
    container.append(empty);
  }
}

document.getElementById('year').textContent = new Date().getFullYear();
dateInput.min = mountainDate();
resetTimeOptions();
dateInput.addEventListener('change', loadAvailability);
document.querySelectorAll('.section-heading, .about-grid, .appointment-intro, .request-form').forEach(observeReveal);
fetch('/projects.json')
  .then(response => response.ok ? response.json() : [])
  .then(renderProjects)
  .catch(() => renderProjects([]));
fetch('books.json')
  .then(response => response.ok ? response.json() : [])
  .then(renderBooks)
  .catch(() => renderBooks([]));

requestForm.addEventListener('submit', async event => {
  event.preventDefault();
  formMessage.classList.remove('is-visible', 'is-error');

  const name = requestForm.elements.name.value.trim();
  const email = requestForm.elements.email.value.trim();
  const note = requestForm.elements.note.value.trim();
  if (dateInput.value && availabilityCheckedDate !== dateInput.value) {
    showMessage('Check Google Calendar availability for this date before choosing a time.', true);
    loadAvailability();
    return;
  }
  if (!name || !email || !dateInput.value || !timeSelect.value) {
    showMessage('Please complete your name, email, date, and start time.', true);
    requestForm.reportValidity();
    return;
  }
  if (dateInput.value < mountainDate()) {
    showMessage('Choose today or a future date in Mountain Time.', true);
    dateInput.focus();
    return;
  }

  submitButton.disabled = true;
  submitButton.firstChild.textContent = 'Sending request… ';
  try {
    const response = await fetch('/api/appointment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name, email, date: dateInput.value, time: timeSelect.value,
        note, website: requestForm.elements.website.value
      })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.error || 'Your request could not be sent. Please try again.');
    }
    requestForm.reset();
    dateInput.min = mountainDate();
    availabilityCheckedDate = '';
    resetTimeOptions();
    availabilityMessage.textContent = '';
    availabilityMessage.classList.remove('is-error');
    showMessage('Your appointment request was sent and is awaiting approval. You’ll hear back by email.');
  } catch (error) {
    showMessage(error.message || 'Your request could not be sent. Please try again.', true);
  } finally {
    submitButton.disabled = false;
    submitButton.firstChild.textContent = 'Send appointment request ';
  }
});
