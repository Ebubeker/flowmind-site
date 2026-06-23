// Assessment form: validate, honeypot, POST to the backend, show success.
// The backend (server.js) lives at /api/assessment on the same origin.
const ENDPOINT = '/api/assessment';

const form = document.getElementById('assessment-form');
const success = document.getElementById('success');
const channelsErr = document.getElementById('channels-err');
const submitBtn = document.getElementById('submit-btn');

function channelsChecked() {
  return form.querySelectorAll('input[name="channels"]:checked').length > 0;
}
form.querySelectorAll('input[name="channels"]').forEach(c =>
  c.addEventListener('change', () => { if (channelsChecked()) channelsErr.classList.remove('show'); }));

function showSuccess() {
  form.style.display = 'none';
  success.style.display = 'block';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function setLoading(on) {
  submitBtn.classList.toggle('loading', on);
  submitBtn.disabled = on;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  // honeypot: real people leave this empty
  if (form.company_extra.value) { showSuccess(); return; }
  if (!form.checkValidity()) { form.reportValidity(); return; }
  if (!channelsChecked()) {
    channelsErr.classList.add('show');
    document.getElementById('channels').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  // build the intake payload
  const fd = new FormData(form);
  const payload = Object.fromEntries(fd.entries());
  payload.channels = fd.getAll('channels');

  setLoading(true);
  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) { showSuccess(); }
    else { throw new Error('bad status ' + res.status); }
  } catch (err) {
    setLoading(false);
    alert("Something went wrong sending that. Please email rexha@beker.dev directly and I'll sort it out.");
  }
});
