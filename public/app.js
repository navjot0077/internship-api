const searchInput = document.getElementById('searchInput');
const modeFilter = document.getElementById('modeFilter');
const refreshBtn = document.getElementById('refreshBtn');
const retryBtn = document.getElementById('retryBtn');
const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorMessage = document.getElementById('errorMessage');
const internshipList = document.getElementById('internshipList');

// Modal elements
const applyModal = document.getElementById('applyModal');
const modalTitle = document.getElementById('modalTitle');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelBtn = document.getElementById('cancelBtn');
const applyForm = document.getElementById('applyForm');
const internshipIdInput = document.getElementById('internshipIdInput');
const applicantName = document.getElementById('applicantName');
const applicantEmail = document.getElementById('applicantEmail');
const portfolioUrl = document.getElementById('portfolioUrl');
const nameError = document.getElementById('nameError');
const emailError = document.getElementById('emailError');
const urlError = document.getElementById('urlError');
const formFeedback = document.getElementById('formFeedback');
const submitBtn = document.getElementById('submitBtn');

// Escape text to prevent XSS when rendering API data
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

function setLoading(isLoading) {
  loadingState.classList.toggle('hidden', !isLoading);
}

function showError(message) {
  errorMessage.textContent = message;
  errorState.classList.remove('hidden');
}

function hideError() {
  errorState.classList.add('hidden');
}

async function loadInternships() {
  hideError();
  setLoading(true);
  internshipList.innerHTML = '';

  try {
    const params = new URLSearchParams();
    if (searchInput.value.trim()) params.set('q', searchInput.value.trim());
    if (modeFilter.value) params.set('mode', modeFilter.value);

    const response = await fetch(`/api/internships?${params.toString()}`);
    const result = await response.json();

    if (!response.ok || result.status !== 'success') {
      throw new Error(result.error?.message || 'Failed to load internships.');
    }

    renderInternships(result.data || []);
  } catch (err) {
    showError(err.message || 'Network error while loading internships.');
  } finally {
    setLoading(false);
  }
}

function renderInternships(items) {
  if (items.length === 0) {
    internshipList.innerHTML = '<div class="status-box">No internships match your filters.</div>';
    return;
  }

  internshipList.innerHTML = items
    .map((item) => {
      const skillsHtml = (item.skills || [])
        .map((skill) => `<span class="tag">${escapeHtml(skill)}</span>`)
        .join('');

      return `
        <article class="card">
          <h3>${escapeHtml(item.title)}</h3>
          <p class="card-meta"><strong>${escapeHtml(item.domain)}</strong> &bull; ${escapeHtml(item.mode)} &bull; ${escapeHtml(item.location)}</p>
          <p class="card-meta">Openings: ${escapeHtml(item.openings)} &bull; Duration: ${escapeHtml(item.duration_weeks)} weeks</p>
          <div class="skills">${skillsHtml}</div>
          <button
            type="button"
            class="btn-primary apply-btn"
            data-id="${escapeHtml(item.id)}"
            data-title="${escapeHtml(item.title)}"
            ${item.applications_open ? '' : 'disabled'}
          >
            ${item.applications_open ? 'Apply Now' : 'Applications Closed'}
          </button>
        </article>
      `;
    })
    .join('');

  document.querySelectorAll('.apply-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      openModal(btn.dataset.id, btn.dataset.title);
    });
  });
}

function openModal(id, title) {
  internshipIdInput.value = id;
  modalTitle.textContent = `Apply: ${title}`;
  applyForm.reset();
  clearFormErrors();
  applyModal.classList.remove('hidden');
}

function closeModal() {
  applyModal.classList.add('hidden');
}

function clearFormErrors() {
  nameError.textContent = '';
  emailError.textContent = '';
  urlError.textContent = '';
  formFeedback.className = 'feedback hidden';
  formFeedback.textContent = '';
}

// Client-side validation matching server rules
function validateClientForm() {
  clearFormErrors();
  let valid = true;

  const name = applicantName.value.trim();
  const email = applicantEmail.value.trim();
  const url = portfolioUrl.value.trim();

  if (name.length < 2) {
    nameError.textContent = 'Please enter at least 2 characters for your name.';
    valid = false;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    emailError.textContent = 'Please enter a valid email address.';
    valid = false;
  }

  if (url) {
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        throw new Error('Invalid protocol');
      }
    } catch {
      urlError.textContent = 'URL must start with http:// or https://';
      valid = false;
    }
  }

  return valid;
}

applyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!validateClientForm()) return;

  submitBtn.disabled = true;
  submitBtn.textContent = 'Submitting...';

  try {
    const id = internshipIdInput.value;
    const response = await fetch(`/api/internships/${encodeURIComponent(id)}/apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        applicant_name: applicantName.value.trim(),
        applicant_email: applicantEmail.value.trim(),
        portfolio_url: portfolioUrl.value.trim(),
      }),
    });

    const result = await response.json();

    if (!response.ok || result.status !== 'success') {
      const details = result.error?.details ? ` (${result.error.details.join(' ')})` : '';
      throw new Error((result.error?.message || 'Submission failed.') + details);
    }

    formFeedback.className = 'feedback success';
    formFeedback.textContent = `Application submitted! Reference ID: #${result.data.application_id}`;
    applyForm.reset();
  } catch (err) {
    formFeedback.className = 'feedback error';
    formFeedback.textContent = err.message || 'Could not submit application. Please try again.';
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Application';
  }
});

searchInput.addEventListener('input', loadInternships);
modeFilter.addEventListener('change', loadInternships);
refreshBtn.addEventListener('click', loadInternships);
retryBtn.addEventListener('click', loadInternships);
closeModalBtn.addEventListener('click', closeModal);
cancelBtn.addEventListener('click', closeModal);
// Accessibility: close modal on Escape key or clicking outside
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !applyModal.classList.contains('hidden')) {
    closeModal();
  }
});

applyModal.addEventListener('click', (e) => {
  if (e.target === applyModal) {
    closeModal();
  }
});
// Initial load
loadInternships();