const ALLOWED_MODES = ['Remote', 'Hybrid', 'On-site'];

function formatInternship(row) {
  if (!row) return null;
  let parsedSkills = [];
  try {
    parsedSkills = JSON.parse(row.skills || '[]');
  } catch {
    parsedSkills = [];
  }

  return {
    id: row.id,
    title: row.title,
    domain: row.domain,
    mode: row.mode,
    location: row.location,
    skills: parsedSkills,
    openings: row.openings,
    duration_weeks: row.duration_weeks,
    applications_open: Boolean(row.applications_open),
  };
}

function validateInternshipInput(body, isPartial = false) {
  const errors = [];

  if (!isPartial || body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 2) {
      errors.push('Title is required and must be at least 2 characters.');
    }
  }

  if (!isPartial || body.domain !== undefined) {
    if (typeof body.domain !== 'string' || body.domain.trim().length < 2) {
      errors.push('Domain is required and must be at least 2 characters.');
    }
  }

  if (!isPartial || body.mode !== undefined) {
    if (!ALLOWED_MODES.includes(body.mode)) {
      errors.push(`Mode must be one of: ${ALLOWED_MODES.join(', ')}.`);
    }
  }

  if (body.openings !== undefined) {
    if (!Number.isInteger(body.openings) || body.openings < 1) {
      errors.push('Openings must be a positive whole number.');
    }
  }

  if (body.duration_weeks !== undefined) {
    if (!Number.isInteger(body.duration_weeks) || body.duration_weeks < 1) {
      errors.push('Duration weeks must be a positive whole number.');
    }
  }

  if (body.skills !== undefined && !Array.isArray(body.skills)) {
    errors.push('Skills must be an array of strings.');
  }

  return errors;
}

function isValidEmail(email) {
  if (typeof email !== 'string') return false;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
}

function isSafeHttpUrl(urlString) {
  if (!urlString) return true; // Optional field
  if (typeof urlString !== 'string') return false;
  try {
    const parsed = new URL(urlString.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateApplicationInput(body) {
  const errors = [];

  if (typeof body.applicant_name !== 'string' || body.applicant_name.trim().length < 2) {
    errors.push('Applicant name is required and must be at least 2 characters.');
  }

  if (!isValidEmail(body.applicant_email)) {
    errors.push('A valid applicant email address is required.');
  }

  if (body.portfolio_url !== undefined && body.portfolio_url !== '' && !isSafeHttpUrl(body.portfolio_url)) {
    errors.push('Portfolio URL must be a valid http:// or https:// link.');
  }

  return errors;
}

module.exports = {
  formatInternship,
  validateInternshipInput,
  validateApplicationInput,
};