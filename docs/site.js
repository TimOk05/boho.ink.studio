const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const replay = document.querySelector('.replay');
const drawingPaths = [...document.querySelectorAll('.poppy-drawing [pathLength]')];
let drawingAnimations = [];

function drawPoppy() {
  drawingAnimations.forEach(animation => animation.cancel());
  if (motionPreference.matches) return;

  drawingAnimations = drawingPaths.map((path, index) => path.animate(
    [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }],
    {
      duration: index < 2 ? 1250 : 980,
      delay: index < 2 ? index * 170 : 380 + (index - 2) * 125,
      easing: 'cubic-bezier(.29,.61,.38,1)',
      fill: 'backwards'
    }
  ));
}

function updateDrawingPreference() {
  drawingAnimations.forEach(animation => animation.cancel());
  if (motionPreference.matches && document.activeElement === replay) {
    document.querySelector('#main').focus({ preventScroll: true });
  }
  replay.hidden = motionPreference.matches;
}

replay.addEventListener('click', drawPoppy);
motionPreference.addEventListener('change', updateDrawingPreference);
updateDrawingPreference();
if ('IntersectionObserver' in window) {
  const artObserver = new IntersectionObserver(entries => {
    if (!entries[0].isIntersecting) return;
    artObserver.disconnect();
    drawPoppy();
  }, { threshold: .2 });
  artObserver.observe(document.querySelector('#hero-art'));
}

const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#nav');
const mobileMenu = matchMedia('(max-width: 760px)');

function setMenu(open) {
  const collapsed = mobileMenu.matches && !open;
  navigation.hidden = collapsed;
  menu.setAttribute('aria-expanded', String(mobileMenu.matches && open));
}

header.classList.add('enhanced');
menu.hidden = false;
setMenu(false);
menu.addEventListener('click', () => setMenu(navigation.hidden));
mobileMenu.addEventListener('change', () => {
  if (mobileMenu.matches && navigation.contains(document.activeElement)) menu.focus();
  if (!mobileMenu.matches && document.activeElement === menu) navigation.querySelector('a').focus();
  setMenu(false);
});
header.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !mobileMenu.matches || navigation.hidden) return;
  setMenu(false);
  menu.focus();
});
navigation.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !mobileMenu.matches) return;

  const target = document.querySelector(link.hash);
  target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
  setMenu(false);
});

const choices = document.querySelector('.placement-choices');
const map = document.querySelector('.placement-map');
const guideNotes = [...document.querySelectorAll('[data-note]')];
const carryPlacement = document.querySelector('.carry-placement');
const placementInput = document.querySelector('#area');

function showPlacement(value) {
  map.dataset.placement = value;
  guideNotes.forEach(note => {
    note.hidden = note.dataset.note !== value;
  });
}

choices.hidden = false;
carryPlacement.hidden = false;
showPlacement(choices.querySelector(':checked').value);
choices.addEventListener('change', event => showPlacement(event.target.value));
carryPlacement.addEventListener('click', event => {
  event.preventDefault();
  const selected = choices.querySelector(':checked');
  showForm();
  placementInput.value = selected.nextElementSibling.textContent;
  clearFieldError(placementInput);
  if (location.hash !== '#enquire') history.pushState(null, '', '#enquire');
  placementInput.focus();
});

const form = document.querySelector('#idea-form');
const preview = document.querySelector('#preview');
const previewText = document.querySelector('#preview-text');
const previewTitle = document.querySelector('#preview-title');
const copyStatus = document.querySelector('.copy-status');
const editableFields = [...form.querySelectorAll('[required]')];

function clearFieldError(field) {
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
  document.getElementById(field.id + '-error').hidden = true;
}

function showForm() {
  preview.hidden = true;
  form.hidden = false;
}

form.noValidate = true;
form.hidden = false;
editableFields.forEach(field => field.addEventListener('input', () => clearFieldError(field)));

form.addEventListener('submit', event => {
  event.preventDefault();
  let firstError = null;

  for (const field of editableFields) {
    clearFieldError(field);
    if (field.value.trim()) continue;

    const errorId = field.id + '-error';
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', errorId);
    document.getElementById(errorId).hidden = false;
    firstError ??= field;
  }

  if (firstError) {
    firstError.focus();
    return;
  }

  const data = new FormData(form);
  previewText.value = [
    'Tattoo enquiry for Katy',
    '',
    'Motif or reference: ' + data.get('idea').trim(),
    'Rough size: ' + data.get('size').trim(),
    'Placement: ' + data.get('area').trim(),
    'Preferred studio location: ' + data.get('studio')
  ].join('\n');
  copyStatus.textContent = '';
  preview.hidden = false;
  form.hidden = true;
  previewTitle.focus();
});

document.querySelector('#edit-notes').addEventListener('click', () => {
  showForm();
  form.elements.idea.focus();
});

document.querySelector('#copy-notes').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(previewText.value);
    copyStatus.textContent = 'Notes copied. Nothing has been sent.';
  } catch {
    previewText.focus();
    previewText.select();
    copyStatus.textContent = 'Copy the selected notes manually. Nothing has been sent.';
  }
});
