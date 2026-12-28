// Aero Jet Technics. Plain JavaScript, no dependencies.
// The page works without this file; each block below adds one small behavior.

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

/* ---------- Mobile menu ---------- */

const nav = $('#site-nav');
const menuButton = $('.menu-button');

function setMenu(open) {
  nav.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', open);
  $('.menu-label').textContent = open ? 'Close' : 'Menu';
}

menuButton.addEventListener('click', () => setMenu(menuButton.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', (event) => { if (event.target.closest('a')) setMenu(false); });
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});

/* ---------- Mark the current section in the menu ---------- */

const navLinks = $$('a[href^="#"]', nav);
const sectionWatcher = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    const link = navLinks.find((a) => a.hash === `#${entry.target.id}`);
    if (entry.isIntersecting) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}, { rootMargin: '-45% 0px -54% 0px' });

navLinks.forEach((link) => sectionWatcher.observe($(link.hash)));

/* ---------- Witness marks line up as each section joint scrolls into view ---------- */

const markWatcher = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add('is-set');
    markWatcher.unobserve(entry.target);
  }
}, { rootMargin: '0px 0px -18% 0px' });

$$('.witness').forEach((mark) => markWatcher.observe(mark));

/* ---------- The engine fan turns as you scroll ---------- */

const rotor = $('.fan-rotor');

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  let queued = false;
  const turn = () => {
    queued = false;
    rotor.style.transform = `rotate(${-scrollY * 0.16}deg)`; // leading edges first
  };
  addEventListener('scroll', () => {
    if (!queued) { queued = true; requestAnimationFrame(turn); }
  }, { passive: true });
  turn();
}

/* ---------- Services: highlight the matching part of the aircraft ---------- */

const scopeFigure = $('.scope-figure');
const scopeItems = $$('.scope li');

function showPart(item) {
  scopeFigure.dataset.active = item.dataset.part;
  for (const other of scopeItems) {
    other.classList.toggle('is-active', other === item);
    $('button', other).setAttribute('aria-pressed', other === item);
  }
}

// On phones the drawing stays pinned, so it follows the category being read
const phone = matchMedia('(max-width: 620px)');
const scopeWatcher = new IntersectionObserver((entries) => {
  const reading = entries.find((entry) => entry.isIntersecting);
  if (reading && phone.matches) showPart(reading.target);
}, { rootMargin: '-55% 0px -44% 0px' });

for (const item of scopeItems) {
  item.addEventListener('click', () => showPart(item));
  item.addEventListener('focusin', () => showPart(item));
  item.addEventListener('pointerenter', (event) => { if (event.pointerType === 'mouse') showPart(item); });
  scopeWatcher.observe(item);
}

/* ---------- Facilities: link the distance list to the chart ---------- */

for (const hub of $$('[data-hub]')) {
  const pair = $$(`[data-hub="${hub.dataset.hub}"]`);
  hub.addEventListener('pointerenter', () => pair.forEach((el) => el.classList.add('is-active')));
  hub.addEventListener('pointerleave', () => pair.forEach((el) => el.classList.remove('is-active')));
}

/* ---------- Quality: show the fastener that moved ---------- */

const marks = $('.marks');
const marksToggle = $('#marks-toggle');
const marksText = $('#marks-text');
const marksQuestion = marksText.textContent;

marksToggle.addEventListener('click', () => {
  const shown = marks.classList.toggle('is-shown');
  marksToggle.textContent = shown ? 'Hide it' : 'Show me';
  marksText.textContent = shown
    ? 'This one. The stripe on the nut no longer meets the stripe on the structure.'
    : marksQuestion;
});

/* ---------- Contact form: check the fields, then open the visitor's email app ---------- */

const form = $('#inquiry');
const result = $('#form-result');
const problems = {
  Name: 'Enter your name.',
  Company: 'Enter your company name.',
  Email: 'Enter an email address we can reply to, such as name@company.com.',
  Message: 'Tell us briefly what you need.',
};

const address = form.getAttribute('action').replace('mailto:', '').trim();

form.noValidate = true;

// Until an address is set in the form's action, say so before anyone starts typing
if (!address) {
  $('#form-note').className = 'tbc';
  $('#form-note').textContent = 'Inquiry address to be confirmed';
}

function checkField(input) {
  const valid = input.value.trim() !== '' && input.checkValidity();
  input.setAttribute('aria-invalid', !valid);
  $(`#${input.id}-error`).textContent = valid ? '' : problems[input.name];
  return valid;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const invalid = $$('[required]', form).filter((input) => !checkField(input));
  if (invalid.length) {
    result.hidden = true;
    invalid[0].focus();
    return;
  }

  const data = Object.fromEntries(new FormData(form));
  const subject = `${data.Topic}: ${data.Company}`;
  const body = `${data.Message.trim()}\n\n${data.Name}\n${data.Company}\n${data.Email}`;

  if (address) {
    const mailBody = body.replace(/\r?\n/g, '\r\n'); // line breaks as email expects them
    location.href = `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(mailBody)}`;
  }
  $('p', result).textContent = address
    ? `Your email app should now be open with the inquiry ready to send. If it is not, copy the text below and send it to ${address}.`
    : 'Our inquiry address is not published yet, so this form cannot send your message. You can copy it and keep it until the address is here.';
  $('pre', result).textContent = `${subject}\n\n${body}`;
  result.hidden = false;
});

// Clear an error as soon as the field is fixed
form.addEventListener('input', (event) => {
  if (event.target.getAttribute('aria-invalid') === 'true') checkField(event.target);
});

$('button', result).addEventListener('click', async (event) => {
  const button = event.currentTarget;
  const text = $('pre', result);
  try {
    await navigator.clipboard.writeText(text.textContent);
    button.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(text); // clipboard blocked: select it so the visitor can copy
    button.textContent = 'Selected, now copy';
  }
  setTimeout(() => { button.textContent = 'Copy inquiry'; }, 2500);
});
