const timeSelect = document.getElementById('appointment-time');
const dateInput = document.getElementById('appointment-date');
const requestForm = document.getElementById('appointment-form');
const formMessage = document.getElementById('form-message');
const submitButton = requestForm.querySelector('button[type="submit"]');

function mountainDate() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date());
  const part = key => parts.find(item => item.type === key).value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function fillTimeSlots() {
  for (let minutes = 7 * 60; minutes <= 20 * 60 + 30; minutes += 30) {
    const hour = Math.floor(minutes / 60);
    const minute = minutes % 60;
    const value = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const label = `${hour % 12 || 12}:${String(minute).padStart(2, '0')} ${hour < 12 ? 'AM' : 'PM'}`;
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    timeSelect.append(option);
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
  }
  if (!container.childElementCount) {
    const empty = document.createElement('p');
    empty.className = 'empty-state';
    empty.textContent = 'Projects will appear here as they are added.';
    container.append(empty);
  }
}

document.getElementById('year').textContent = new Date().getFullYear();
dateInput.min = mountainDate();
fillTimeSlots();
fetch('/projects.json')
  .then(response => response.ok ? response.json() : [])
  .then(renderProjects)
  .catch(() => renderProjects([]));

requestForm.addEventListener('submit', async event => {
  event.preventDefault();
  formMessage.classList.remove('is-visible', 'is-error');

  const name = requestForm.elements.name.value.trim();
  const email = requestForm.elements.email.value.trim();
  const note = requestForm.elements.note.value.trim();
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
      if (response.status === 503) {
        throw new Error('Appointment email is not configured yet. Please contact the site owner directly.');
      }
      throw new Error(result.error || 'Your request could not be sent. Please try again.');
    }
    requestForm.reset();
    dateInput.min = mountainDate();
    showMessage('Your appointment request was sent and is awaiting approval. You’ll hear back by email.');
  } catch (error) {
    showMessage(error.message || 'Your request could not be sent. Please try again.', true);
  } finally {
    submitButton.disabled = false;
    submitButton.firstChild.textContent = 'Send appointment request ';
  }
});
