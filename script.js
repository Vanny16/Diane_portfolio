'use strict';

// 01 — Edit contact information here before publishing.
const CONTACT = {
  // The screenshot truncated the email; .com is inferred. Verify this address.
  email: 'preciousfallorina66@gmail.com',
  // Replace the search URL with the owner's actual Facebook profile URL.
  facebook: 'https://www.facebook.com/search/people/?q=Precious%20Diane%20Fallorina'
};
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

$('#email-display').textContent = CONTACT.email;
$('#email-display').title = CONTACT.email;
$('#send-email').href = `mailto:${CONTACT.email}`;
$('#facebook-link').href = CONTACT.facebook;

// 02 — Small notification messages.
let toastTimeout;
function notify(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => toast.classList.remove('visible'), 3000);
}

// 03 — Mobile navigation and active section highlighting.
const menu = $('.menu-toggle');
const nav = $('.navigation');
const links = $$('.nav-link');
const sections = $$('.section');
function closeMenu() {
  nav.classList.remove('open');
  menu.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-label', 'Open navigation');
}
menu.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
});
links.forEach(link => link.addEventListener('click', closeMenu));
$('.brand').addEventListener('click', closeMenu);
document.addEventListener('click', event => {
  if (!nav.contains(event.target) && !menu.contains(event.target)) closeMenu();
});
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
function setActive(id) {
  links.forEach(link => {
    const active = link.hash === `#${id}`;
    link.classList.toggle('active', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
function updateNavigation() {
  const marker = $('.site-header').offsetHeight + Math.min(180, window.innerHeight * .25);
  let current = sections[0].id;
  sections.forEach(section => { if (section.getBoundingClientRect().top <= marker) current = section.id; });
  if (window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4) current = 'contact';
  setActive(current);
}
let scrollPending = false;
window.addEventListener('scroll', () => {
  if (!scrollPending) {
    scrollPending = true;
    requestAnimationFrame(() => { updateNavigation(); scrollPending = false; });
  }
}, { passive: true });
window.addEventListener('resize', () => { if (innerWidth > 600) closeMenu(); updateNavigation(); });
updateNavigation();

// 04 — Browser-local image storage. IndexedDB stores original image blobs.
// Images are never uploaded to a server. If storage is unavailable, previews
// still work for the current page session.
let dbPromise;
function openImageDatabase() {
  if (!dbPromise) dbPromise = new Promise((resolve, reject) => {
    if (!window.indexedDB) return reject(new Error('IndexedDB unavailable'));
    const request = indexedDB.open('precious-portfolio-images', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('images');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Image database blocked'));
  });
  return dbPromise;
}
async function storeImage(key, blob) {
  const db = await openImageDatabase();
  return new Promise((resolve, reject) => {
    const transaction = db.transaction('images', 'readwrite');
    transaction.objectStore('images').put(blob, key);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
    transaction.onabort = () => reject(transaction.error);
  });
}
async function loadImage(key) {
  const db = await openImageDatabase();
  return new Promise((resolve, reject) => {
    const request = db.transaction('images', 'readonly').objectStore('images').get(key);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
const urls = new Map();
function showImage(key, file) {
  const previous = urls.get(key);
  const url = URL.createObjectURL(file);
  urls.set(key, url);
  if (key === 'profile') {
    const img = $('#profile-image');
    img.src = url;
    img.alt = 'Profile photo of Precious Diane Fallorina';
  } else {
    const card = $(`[data-project="${key}"]`);
    const image = $('.project-image', card);
    image.src = url;
    image.hidden = false;
    $('.project-placeholder', card).hidden = true;
  }
  if (previous) URL.revokeObjectURL(previous);
}
async function validateImage(file) {
  if (!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)) throw new Error('Choose a PNG, JPG, WebP, or GIF image.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Please choose an image smaller than 15 MB.');
  const url = URL.createObjectURL(file);
  try {
    await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = resolve;
      img.onerror = () => reject(new Error('This image cannot be opened. Choose another file.'));
      img.src = url;
    });
  } finally { URL.revokeObjectURL(url); }
}
const changedKeys = new Set();
$$('.image-input').forEach(input => {
  const key = input.dataset.imageKey;
  loadImage(key).then(blob => { if (blob && !changedKeys.has(key)) showImage(key, blob); }).catch(() => {});
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    try { await validateImage(file); } catch (error) { notify(error.message); return; }
    changedKeys.add(key);
    showImage(key, file);
    try { await storeImage(key, file); notify('Image updated and saved in this browser.'); }
    catch { notify('Image updated for this session. Browser storage is unavailable.'); }
  });
});

// 05 — Project image lightbox.
const dialog = $('#image-dialog');
const dialogImage = $('#dialog-image');
const dialogPlaceholder = $('#dialog-placeholder');
$$('.project-card').forEach(card => {
  const preview = () => {
    const image = $('.project-image', card);
    $('#dialog-title').textContent = $('h3', card).textContent;
    if (!image.hidden) {
      dialogImage.src = image.src;
      dialogImage.alt = image.alt;
      dialogImage.hidden = false;
      dialogPlaceholder.hidden = true;
    } else {
      dialogImage.hidden = true;
      dialogImage.removeAttribute('src');
      dialogPlaceholder.textContent = `${$('.project-placeholder', card).textContent} — choose Replace Image to add your artwork.`;
      dialogPlaceholder.hidden = false;
    }
    if (!dialog.open) dialog.showModal();
  };
  $('.zoom-button', card).addEventListener('click', preview);
  $('.project-media', card).addEventListener('click', event => {
    if (event.target.closest('button, label, input')) return;
    preview();
  });
});
$('.close-dialog').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
dialog.addEventListener('close', () => { dialogImage.removeAttribute('src'); dialogImage.hidden = true; });

// 06 — Copy email (including a fallback for locally opened HTML files).
$('#copy-email').addEventListener('click', async () => {
  try {
    if (!navigator.clipboard?.writeText) throw new Error('Clipboard API unavailable');
    await navigator.clipboard.writeText(CONTACT.email);
    notify('Email address copied!');
  } catch {
    const field = document.createElement('textarea');
    field.value = CONTACT.email;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;left:-9999px;top:0;';
    document.body.append(field);
    field.select();
    let copied = false;
    try { copied = document.execCommand('copy'); } catch { /* manual fallback */ }
    field.remove();
    $('#copy-email').focus();
    if (copied) notify('Email address copied!');
    else window.prompt('Copy this email address:', CONTACT.email);
  }
});

// 07 — Scroll-triggered entrance animations, with staggered cards.
// Content is never hidden unless IntersectionObserver is available.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let revealObserver;
function initReveals() {
  if (revealObserver) revealObserver.disconnect();
  document.documentElement.classList.remove('motion-ready');
  $$('.reveal-pending').forEach(el => el.classList.remove('reveal-pending'));
  if (motionPreference.matches || !('IntersectionObserver' in window)) return;
  const groups = [
    '#work > .container > .eyebrow, #work h2, #work .section-intro',
    '.project-card', '.about-card, .skills-card', '.skill',
    '.contact-panel > .eyebrow, .contact-panel > h2, .contact-intro',
    '.contact-card'
  ];
  revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('reveal-pending');
      entry.target.classList.add('reveal-visible');
      revealObserver.unobserve(entry.target);
    });
  }, { threshold: 0.08 });
  groups.forEach(selector => {
    $$(selector).forEach((element, index) => {
      if (element.classList.contains('reveal-visible')) return;
      element.style.setProperty('--reveal-delay', `${Math.min(index * 85, 255)}ms`);
      element.classList.add('reveal-pending');
      revealObserver.observe(element);
    });
  });
  document.documentElement.classList.add('motion-ready');
}
initReveals();
motionPreference.addEventListener?.('change', initReveals);

// Keyboard navigation must never land on invisible content.
document.addEventListener('focusin', event => {
  let element = event.target.closest('.reveal-pending');
  while (element) {
    element.classList.remove('reveal-pending');
    element.classList.add('reveal-visible');
    revealObserver?.unobserve(element);
    element = element.parentElement?.closest('.reveal-pending');
  }
});

// Fade in newly selected or restored artwork, including the profile photo.
$$('.project-image, #profile-image').forEach(image => {
  image.addEventListener('load', () => {
    image.classList.remove('image-refreshed');
    void image.offsetWidth;
    image.classList.add('image-refreshed');
  });
});
