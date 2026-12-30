const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.navigation');
const navigationLinks = [...navigation.querySelectorAll('a')];

function closeMenu() {
  menuButton.setAttribute('aria-expanded', 'false');
}

menuButton.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!expanded));
});

navigation.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});

document.querySelector('.header-inner').addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

const sections = navigationLinks.map((link) => document.querySelector(link.hash));
let scrollUpdatePending = false;

function updateCurrentSection() {
  const readingLine = Math.min(window.innerHeight * 0.35, 180);
  const current = sections.findLast((section) => section.getBoundingClientRect().top <= readingLine);
  navigationLinks.forEach((link) => {
    if (link.hash === '#' + (current ?? sections[0]).id) {
      link.setAttribute('aria-current', 'location');
    } else {
      link.removeAttribute('aria-current');
    }
  });
  scrollUpdatePending = false;
}

window.addEventListener('scroll', () => {
  if (!scrollUpdatePending) {
    scrollUpdatePending = true;
    requestAnimationFrame(updateCurrentSection);
  }
}, { passive: true });
updateCurrentSection();

const brief = document.querySelector('.brief');
const form = document.querySelector('#brief-form');
const purpose = document.querySelector('#tujuan');
const status = form.querySelector('.form-status');

document.querySelector('.service-list').addEventListener('click', (event) => {
  const link = event.target.closest('[data-kind]');
  if (!link) return;
  form.elements.layanan.value = link.dataset.kind;
  brief.open = true;
  purpose.focus({ preventScroll: true });
});

form.addEventListener('input', () => {
  purpose.setCustomValidity('');
  status.textContent = '';
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const goal = data.get('tujuan').trim();

  if (!goal) {
    purpose.setCustomValidity('Tuliskan tujuan riset Anda.');
    purpose.reportValidity();
    return;
  }

  const region = data.get('wilayah').trim();
  const timing = data.get('jadwal').trim();
  const lines = [
    'BRIEF RISET',
    'Nusantara Raya Polling',
    '',
    'Layanan: ' + data.get('layanan'),
    '',
    'Tujuan riset',
    goal,
  ];

  if (region) lines.push('', 'Wilayah atau kelompok yang dikaji', region);
  if (timing) lines.push('', 'Perkiraan jadwal', timing);

  const file = new Blob([lines.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(file);
  const download = document.createElement('a');
  download.href = url;
  download.download = 'brief-riset-nrp.txt';
  document.body.append(download);
  download.click();
  download.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Brief siap diunduh melalui browser Anda.';
});
