import { createClient } from '@supabase/supabase-js';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const app = document.querySelector('#app');
let pendingDeliveryCoordinates = null;
let deliveryMap = null;
let deliveryMarker = null;
let productImageViewer = null;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
const supabase = supabaseConfigured ? createClient(supabaseUrl, supabasePublishableKey, {
  auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true, flowType: 'pkce' },
}) : null;

const suspiciousInputPattern = /(?:--|;|\/\*|\*\/|\b(?:select|insert|update|delete|drop|union|alter|create|truncate)\b)/i;
const ascendingOrDescendingDigits = /(?:0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|6543|5432|4321|3210)/;
const boliviaPhonePattern = /^(?:\+?591)?[67]\d{7}$/;
const CART_STORAGE_KEY = 'chiqui-waffles-cart-v1';
const INTRO_SLIDES = [
  {
    eyebrow: 'CONÓCENOS',
    title: 'Nuestra historia',
    text: 'Chiqui Waffle nació de una meta personal y de una pregunta sencilla: ¿qué producto podía alegrar el día dentro del colegio? Así comenzaron los primeros waffles, preparados con cariño y convertidos en una experiencia para compartir.',
  },
  {
    eyebrow: 'LO QUE NOS MUEVE',
    title: 'Misión',
    text: 'Crear momentos divertidos y especiales a través de waffles deliciosos, hechos con dedicación. Queremos ofrecer productos accesibles y una experiencia cercana, alegre y auténtica.',
    background: '/assets/productos-webp/chiqui-waffle-mision.webp',
  },
  {
    eyebrow: 'HACIA DÓNDE VAMOS',
    title: 'Visión',
    text: 'Ser una marca juvenil reconocida por su autenticidad y estilo único, demostrando que un sueño pequeño puede convertirse, con esfuerzo y constancia, en algo grande y memorable.',
    background: '/assets/productos-webp/chiqui-waffle-vision.webp',
  },
  {
    eyebrow: 'NUESTRA ESENCIA',
    title: 'Valores',
    text: 'Somos una marca juvenil, cercana, divertida, emprendedora y auténtica. Trabajamos con esfuerzo, responsabilidad, compromiso, constancia y calidad en cada detalle.',
    tags: ['Juvenil', 'Cercana', 'Divertida', 'Emprendedora', 'Auténtica'],
    background: '/assets/productos-webp/chiqui-waffle-valores.webp',
  },
];
const PRODUCTS = [
  { id: 'clasico', name: 'Waffle clásico', description: 'Con azúcar impalpable y miel.', price: 18, image: './assets/productos-webp/waffle-clasico.webp', ingredients: ['Harina de trigo', 'Mantequilla', 'Jarabe de arce'] },
  { id: 'frutal', name: 'Waffle frutal', description: 'Frutilla, banana y crema.', price: 25, image: './assets/productos-webp/waffle-frutal.webp', ingredients: ['Harina de trigo', 'Frutilla, plátano, kiwi y arándanos', 'Crema chantilly', 'Miel', 'Azúcar impalpable'] },
  { id: 'chocolate', name: 'Waffle de chocolate', description: 'Chocolate, galleta y crema.', price: 28, image: './assets/productos-webp/waffle-chocolate.webp', ingredients: ['Harina de trigo', 'Salsa de chocolate', 'Chispas de chocolate', 'Crema chantilly', 'Barquillo y trozos de chocolate'] },
];
const ICON_PATHS = {
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.4L21 8H6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  login: '<path d="M10 17l5-5-5-5M15 12H3M21 19V5a2 2 0 0 0-2-2h-6"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21a7 7 0 0 1 14 0"/>',
  phone: '<path d="M6.6 3.5 9 3l2 4-1.8 1.8a14 14 0 0 0 5.9 5.9L17 13l4 2-.5 2.4a2 2 0 0 1-2.2 1.6A16.5 16.5 0 0 1 5 5.7 2 2 0 0 1 6.6 3.5Z"/>',
  whatsapp: '<path d="M20.5 11.6a8.5 8.5 0 0 1-12.6 7.3L4 20l1.2-3.9a8.5 8.5 0 1 1 15.3-4.5Z"/><path d="M8.5 8.2c.2-.4.5-.4.8-.4h.5c.2 0 .4.1.5.4l.7 1.6c.1.2.1.4 0 .6l-.5.7c-.1.2-.2.3 0 .5.4.7 1 1.3 1.7 1.7.2.1.3.1.5 0l.7-.5c.2-.1.4-.1.6 0l1.6.7c.2.1.3.3.3.5v.5c0 .3 0 .6-.4.8-.4.2-1.2.4-2.1.1-1.1-.4-2.1-1.1-3-2s-1.6-1.9-2-3c-.3-.9-.1-1.7.1-2.2Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>', arrowLeft: '<path d="M19 12H5M11 18l-6-6 6-6"/>',
  chevronRight: '<path d="m9 18 6-6-6-6"/>', minus: '<path d="M5 12h14"/>', check: '<path d="m5 12 4 4L19 6"/>',
  facebook: '<path d="M14 21v-5h3l1-4h-4V9c0-.8.3-1 1-1h3V4h-3c-3.3 0-5 1.9-5 5v3H7v4h3v5"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".8" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M14 4v10.2a4.2 4.2 0 1 1-3.2-4.1v3.2a1.4 1.4 0 1 0 1.4 1.4V4h3.2c.3 1.6 1.3 2.7 2.8 3.2v3.1A7 7 0 0 1 14 8.8"/>',
};
const svgIcon = (name, className = '') => `<svg class="ui-icon ${className}" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name] || ''}</svg>`;
const icon = (name, className = '') => `<span class="provider-icon ${className}" aria-hidden="true">${svgIcon(name)}</span>`;
let carouselTouchStartX = null;

const frame = (content, className = '') => `<section class="phone screen ${className}">${content}</section>`;
const escapeHtml = (value = '') => String(value).replace(/[&<>'"]/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[character]));

function normalizePhone(value) {
  return value.replace(/[^\d+]/g, '').replace(/^\+591/, '').replace(/^591/, '');
}

function hasSuspiciousInput(value) {
  return suspiciousInputPattern.test(value);
}

function validatePassword(value) {
  return {
    length: value.length >= 8,
    uppercase: /[A-ZÁÉÍÓÚÑ]/.test(value),
    number: /\d/.test(value),
    special: /[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9]/.test(value),
    sequence: !ascendingOrDescendingDigits.test(value),
  };
}

function setStatus(selector, message, tone = '') {
  const element = document.querySelector(selector);
  if (!element) return;
  element.textContent = message;
  element.dataset.tone = tone;
}

function getCart() {
  try {
    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || '[]');
    return Array.isArray(stored) ? stored.filter((item) => PRODUCTS.some((product) => product.id === item.id) && Number(item.quantity) > 0).map((item) => ({ id: item.id, quantity: Math.min(99, Math.max(1, Number(item.quantity))) })) : [];
  } catch {
    return [];
  }
}

function saveCart(cart) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
}

function cartCount(cart = getCart()) {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function cartDetails(cart = getCart()) {
  return cart.map((item) => ({ ...item, product: PRODUCTS.find((product) => product.id === item.id) })).filter((item) => item.product);
}

function cartTotal(cart = getCart()) {
  return cartDetails(cart).reduce((total, item) => total + item.product.price * item.quantity, 0);
}

function formatPrice(value) {
  return `Bs. ${new Intl.NumberFormat('es-BO', { maximumFractionDigits: 0 }).format(value)}`;
}

function addToCart(productId) {
  const cart = getCart();
  const existing = cart.find((item) => item.id === productId);
  if (existing) existing.quantity = Math.min(99, existing.quantity + 1);
  else cart.push({ id: productId, quantity: 1 });
  saveCart(cart);
}

function changeCartQuantity(productId, delta) {
  const cart = getCart();
  const item = cart.find((entry) => entry.id === productId);
  if (!item) return;
  item.quantity += delta;
  saveCart(item.quantity > 0 ? cart : cart.filter((entry) => entry.id !== productId));
}

function removeFromCart(productId) {
  saveCart(getCart().filter((item) => item.id !== productId));
}

function updateCatalogCartUI(productId = '', message = 'Producto agregado al carrito.') {
  const cart = getCart();
  document.querySelectorAll('.cart-count').forEach((element) => {
    element.textContent = cartCount(cart);
    element.classList.remove('bump');
    void element.offsetWidth;
    element.classList.add('bump');
  });
  const drawerCount = document.querySelector('#drawer-cart-count');
  if (drawerCount) drawerCount.textContent = `${cartCount(cart)} producto(s)`;
  setStatus('#catalog-status', message);
  const button = document.querySelector(`.product-card[data-product-id="${productId}"] .small-button`);
  if (!button) return;
  const originalLabel = button.dataset.originalLabel || button.textContent;
  button.dataset.originalLabel = originalLabel;
  button.textContent = 'Agregado ✓';
  button.classList.add('is-added');
  window.clearTimeout(Number(button.dataset.resetTimer));
  button.dataset.resetTimer = String(window.setTimeout(() => {
    button.textContent = originalLabel;
    button.classList.remove('is-added');
  }, 1400));
}

function renderSplash() {
  app.innerHTML = frame(`
    <span class="decor one" aria-hidden="true"></span><span class="decor two" aria-hidden="true"></span>
    <span class="decor three" aria-hidden="true"></span><span class="decor four" aria-hidden="true"></span>
    <div class="brand-lockup"><img class="brand-image splash-logo" src="./assets/productos-webp/logo-chiqui-waffles.webp" alt="Chiqui Waffle" /></div>
    <div class="loading-copy"><p>Preparando algo delicioso...</p><div class="progress" role="progressbar" aria-label="Cargando Chiqui Waffles"><span></span></div><small>Hecho con cariño, servido con alegría</small></div>
  `, 'splash');
  window.setTimeout(async () => {
    if (!supabase) return renderWelcome();
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      await syncProfile(data.session.user);
      renderGuestHome(true);
      await maybePromptForWhatsapp(data.session.user);
      return;
    }
    sanitizeAuthUrl();
    renderWelcome();
  }, 1200);
}

function renderWelcome() {
  const slides = INTRO_SLIDES.map((slide, index) => `
    <article class="story-slide ${index === 0 ? 'active' : ''}" data-slide-index="${index}" aria-hidden="${index === 0 ? 'false' : 'true'}"${slide.background ? ` style="--story-bg: url('${slide.background}')"` : ''}>
      <div class="story-slide-content"><p class="eyebrow">${slide.eyebrow}</p><h1>${slide.title}</h1><p>${slide.text}</p>${slide.tags ? `<div class="story-tags">${slide.tags.map((tag) => `<span>${tag}</span>`).join('')}</div>` : ''}</div>
    </article>
  `).join('');
  const dots = INTRO_SLIDES.map((slide, index) => `<button class="carousel-dot ${index === 0 ? 'active' : ''}" type="button" data-action="carousel-goto" data-slide-index="${index}" aria-label="Ir a ${slide.title}" aria-current="${index === 0 ? 'true' : 'false'}"></button>`).join('');
  app.innerHTML = frame(`
    <div class="top-brand"><img class="brand-image welcome-logo" src="./assets/productos-webp/logo-chiqui-waffles.webp" alt="Chiqui Waffle" /></div>
    <div class="intro-carousel" data-carousel-index="0" aria-label="Conoce Chiqui Waffle">
      <div class="story-viewport" data-carousel-touch>
        ${slides}
      </div>
      <div class="carousel-meta"><span id="carousel-progress">1 de ${INTRO_SLIDES.length}</span><div class="carousel-dots">${dots}</div></div>
      <div class="carousel-controls"><button class="carousel-arrow" type="button" data-action="carousel-prev" aria-label="Ver información anterior" disabled>${svgIcon('arrowLeft')}</button><button class="carousel-arrow" type="button" data-action="carousel-next" aria-label="Ver siguiente información">${svgIcon('arrowRight')}</button></div>
    </div>
    <div class="welcome-action"><button class="primary-button" id="start-button" type="button" data-action="start" hidden>Comenzar</button><p class="tagline">Conoce nuestra historia antes de pedir</p></div>
  `, 'welcome');
  attachCarouselTouch();
}

function updateCarousel(nextIndex) {
  const carousel = document.querySelector('[data-carousel-index]');
  if (!carousel) return;
  const index = Math.max(0, Math.min(INTRO_SLIDES.length - 1, nextIndex));
  carousel.dataset.carouselIndex = index;
  document.querySelectorAll('.story-slide').forEach((slide, slideIndex) => {
    const active = slideIndex === index;
    slide.classList.toggle('active', active);
    slide.setAttribute('aria-hidden', String(!active));
  });
  document.querySelectorAll('.carousel-dot').forEach((dot, dotIndex) => {
    const active = dotIndex === index;
    dot.classList.toggle('active', active);
    dot.setAttribute('aria-current', String(active));
  });
  const progress = document.querySelector('#carousel-progress');
  if (progress) progress.textContent = `${index + 1} de ${INTRO_SLIDES.length}`;
  const previous = document.querySelector('[data-action="carousel-prev"]');
  const next = document.querySelector('[data-action="carousel-next"]');
  const start = document.querySelector('#start-button');
  if (previous) previous.disabled = index === 0;
  if (next) next.hidden = index === INTRO_SLIDES.length - 1;
  if (start) start.hidden = index !== INTRO_SLIDES.length - 1;
}

function attachCarouselTouch() {
  const viewport = document.querySelector('[data-carousel-touch]');
  if (!viewport) return;
  viewport.addEventListener('touchstart', (event) => { carouselTouchStartX = event.changedTouches[0]?.clientX ?? null; }, { passive: true });
  viewport.addEventListener('touchend', (event) => {
    if (carouselTouchStartX === null) return;
    const endX = event.changedTouches[0]?.clientX ?? carouselTouchStartX;
    const difference = endX - carouselTouchStartX;
    carouselTouchStartX = null;
    if (Math.abs(difference) < 45) return;
    const index = Number(document.querySelector('[data-carousel-index]')?.dataset.carouselIndex || 0);
    updateCarousel(index + (difference < 0 ? 1 : -1));
  }, { passive: true });
}

function renderAuthChoice() {
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back">${svgIcon('arrowLeft')}&nbsp; Volver</button>
    <div class="auth-heading"><img class="brand-image auth-logo" src="./assets/productos-webp/logo-chiqui-waffles.webp" alt="Chiqui Waffle" /><h1>¿Cómo quieres<br />continuar?</h1><p>Crea una cuenta para comprar o entra como invitado para mirar el catálogo.</p></div>
    <div class="choice-stack">
      <button class="choice primary" type="button" data-action="create-account">${icon('plus')}<span><span class="choice-title">Crear una cuenta</span><span class="choice-subtitle">Regístrate con tu correo electrónico</span></span><span class="choice-arrow" aria-hidden="true">${svgIcon('chevronRight')}</span></button>
      <button class="choice" type="button" data-action="login">${icon('login', 'login-icon')}<span><span class="choice-title">Iniciar sesión</span><span class="choice-subtitle">Usa tu correo y contraseña</span></span><span class="choice-arrow" aria-hidden="true">${svgIcon('chevronRight')}</span></button>
      <button class="choice" type="button" data-action="facebook-login">${icon('user', 'facebook-icon')}<span><span class="choice-title">Continuar con Facebook</span><span class="choice-subtitle">Accede con tu cuenta de Facebook</span></span><span class="choice-arrow" aria-hidden="true">${svgIcon('chevronRight')}</span></button>
      <button class="choice guest-choice" type="button" data-action="guest">${icon('user', 'guest-icon')}<span><span class="choice-title">Continuar como invitado</span><span class="choice-subtitle">Explora la app; necesitarás cuenta para comprar</span></span><span class="choice-arrow" aria-hidden="true">${svgIcon('chevronRight')}</span></button>
    </div>
    <p class="auth-status" id="auth-status" role="status" aria-live="polite"></p>
    <p class="trust-note">El correo sirve para verificar tu cuenta y recuperar el acceso. El WhatsApp coordina la entrega.</p>
  `, 'auth');
}

function renderCreateAccount() {
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back-auth">${svgIcon('arrowLeft')}&nbsp; Volver</button>
    <div class="auth-heading form-heading"><img class="brand-image auth-logo" src="./assets/productos-webp/logo-chiqui-waffles.webp" alt="Chiqui Waffle" /><h1>Crear una cuenta</h1><p>Completa tus datos para comprar y coordinar la entrega por WhatsApp.</p></div>
    <form class="signup-form" id="signup-form" novalidate aria-labelledby="signup-title">
      <h2 id="signup-title" class="sr-only">Datos de la cuenta</h2>
      <div class="field-group"><label for="full-name">Nombre completo <span aria-hidden="true">*</span></label><input id="full-name" name="fullName" type="text" autocomplete="name" placeholder="Ej. Ana Pérez" required minlength="2" enterkeyhint="next" /><small>Usaremos tu nombre para identificar tu pedido.</small></div>
      <div class="field-group"><label for="email">Correo electrónico <span aria-hidden="true">*</span></label><input id="email" name="email" type="email" autocomplete="email" placeholder="tu@correo.com" required enterkeyhint="next" /><small>Lo usaremos para verificar tu cuenta y recuperar tu contraseña.</small></div>
      <div class="field-group"><label for="whatsapp">Teléfono de WhatsApp <span aria-hidden="true">*</span></label><input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="+591 700 00000" required pattern="^[+0-9 ()-]{8,20}$" enterkeyhint="next" /><small>Lo necesitamos para coordinar la entrega y darte soporte.</small></div>
      <div class="field-group"><label for="password">Contraseña <span aria-hidden="true">*</span></label><input id="password" name="password" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" required minlength="8" enterkeyhint="next" /><small>8+ caracteres, mayúscula, número y carácter especial.</small></div>
      <div class="field-group"><label for="password-confirmation">Confirmar contraseña <span aria-hidden="true">*</span></label><input id="password-confirmation" name="passwordConfirmation" type="password" autocomplete="new-password" placeholder="Repite tu contraseña" required minlength="8" enterkeyhint="done" /><small>Las contraseñas deben coincidir.</small></div>
      <p class="form-status" id="signup-status" role="status" aria-live="polite"></p><button class="primary-button form-submit" type="submit">Crear cuenta</button><p class="form-legal">Al continuar aceptas nuestros términos y política de privacidad.</p>
    </form>
  `, 'auth form-screen');
  attachSignupValidation();
}

function renderLogin() {
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back-auth">${svgIcon('arrowLeft')}&nbsp; Volver</button>
    <div class="auth-heading form-heading"><img class="brand-image auth-logo" src="./assets/productos-webp/logo-chiqui-waffles.webp" alt="Chiqui Waffle" /><h1>Iniciar sesión</h1><p>Entra para continuar con tus compras y pedidos.</p></div>
    <form class="signup-form" id="login-form" novalidate>
      <div class="field-group"><label for="login-email">Correo electrónico <span aria-hidden="true">*</span></label><input id="login-email" type="email" autocomplete="email" placeholder="tu@correo.com" required /></div>
      <div class="field-group"><label for="login-password">Contraseña <span aria-hidden="true">*</span></label><input id="login-password" type="password" autocomplete="current-password" placeholder="Tu contraseña" required minlength="8" /></div>
      <p class="form-status" id="login-status" role="status" aria-live="polite"></p><button class="primary-button form-submit" type="submit">Entrar</button><button class="text-button" type="button" data-action="reset-password">Olvidé mi contraseña</button>
    </form>
  `, 'auth form-screen');
}

function renderGuestHome(authenticated = false, notice = '') {
  const cart = getCart();
  const productCards = PRODUCTS.map((product) => `
    <article class="product-card" data-action="view-product" data-product-id="${product.id}" tabindex="0" role="button" aria-label="Ver detalles de ${escapeHtml(product.name)}">
      <button class="product-art waffle-art product-photo-button" type="button" data-action="view-product" data-product-id="${product.id}" aria-label="Ver detalles de ${escapeHtml(product.name)}"><img src="${product.image}" alt="${escapeHtml(product.name)}" loading="eager" decoding="async" /></button>
      <div><h2>${escapeHtml(product.name)}</h2><p>${escapeHtml(product.description)}</p><strong>${formatPrice(product.price)}</strong></div>
      <button type="button" class="small-button" data-action="add-product" data-product-id="${product.id}">Agregar</button>
    </article>
  `).join('');
  app.innerHTML = frame(`
    <div class="guest-header"><button class="menu-button" type="button" data-action="open-menu" aria-label="Abrir menú" aria-expanded="false">${svgIcon('menu')}</button><img class="brand-image compact-logo" src="./assets/productos-webp/mascot-waffle.webp" alt="Chiqui Waffle" /><div class="header-actions"><button class="cart-button" type="button" data-action="cart" aria-label="Abrir carrito">${svgIcon('cart')}<span class="cart-count">${cartCount(cart)}</span></button></div></div>
    <div class="catalog-heading"><p class="eyebrow">MENÚ DE HOY</p><h1>Elige tu momento dulce</h1><p>Explora nuestros waffles. Toca una tarjeta o pulsa Agregar para sumarlo al carrito.</p></div>
    <div class="product-list">${productCards}</div>
    <p class="form-status catalog-status" id="catalog-status" role="status" aria-live="polite">${escapeHtml(notice)}</p>${authenticated ? '' : `<button class="secondary-button" type="button" data-action="account">Iniciar sesión para comprar</button>`}
    <div class="drawer-backdrop" data-action="close-menu" aria-hidden="true"></div>
    <aside class="side-drawer" id="side-drawer" aria-label="Menú lateral" aria-hidden="true">
      <div class="drawer-header"><div><p class="eyebrow">CHIQUI WAFFLES</p><h2>Menú</h2></div><button class="drawer-close" type="button" data-action="close-menu" aria-label="Cerrar menú">${svgIcon('close')}</button></div>
      <nav class="drawer-nav"><button class="drawer-item active" type="button" data-action="profile">${icon('user', 'drawer-icon')}<span><strong>Perfil</strong><small>Nombre y WhatsApp</small></span><span aria-hidden="true">${svgIcon('chevronRight')}</span></button><button class="drawer-item" type="button" data-action="cart">${icon('cart', 'drawer-icon')}<span><strong>Carrito</strong><small id="drawer-cart-count">${cartCount(cart)} producto(s)</small></span><span aria-hidden="true">${svgIcon('chevronRight')}</span></button>${authenticated ? `<button class="drawer-item logout-item" type="button" data-action="logout">${icon('login', 'drawer-icon')}<span><strong>Cerrar sesión</strong><small>Salir de tu cuenta</small></span><span aria-hidden="true">${svgIcon('chevronRight')}</span></button>` : ''}</nav>
      <a class="support-card" href="https://wa.me/59174342594" target="_blank" rel="noopener noreferrer" aria-label="Abrir soporte por WhatsApp">
        <span class="support-logo-wrap" aria-hidden="true"><img src="./assets/productos-webp/mascot-waffle.webp" alt="" /></span><span><strong>¿Necesitas ayuda?</strong><small>Escríbenos por WhatsApp</small></span><span class="support-arrow" aria-hidden="true">${svgIcon('arrowRight')}</span>
      </a>
      <div class="social-section"><p class="social-label">SÍGUENOS</p><div class="social-links"><a class="social-link facebook-social" href="https://www.facebook.com/profile.php?id=61596058134934" target="_blank" rel="noopener noreferrer" aria-label="Abrir Facebook de Chiqui Waffle">${svgIcon('facebook')}</a><a class="social-link instagram-social" href="https://www.instagram.com/chiqui.waffle.26?evlk=bG42Z251ZGM4ZnEw" target="_blank" rel="noopener noreferrer" aria-label="Abrir Instagram de Chiqui Waffle">${svgIcon('instagram')}</a><a class="social-link tiktok-social" href="https://www.tiktok.com/@chiquiwaffle26?is_from_webapp=1&sender_device=pc" target="_blank" rel="noopener noreferrer" aria-label="Abrir TikTok de Chiqui Waffle">${svgIcon('tiktok')}</a></div></div>
      <div class="drawer-footer"><span class="drawer-session-icon" aria-hidden="true">${authenticated ? svgIcon('check') : svgIcon('user')}</span><span><strong>${authenticated ? 'Sesión iniciada' : 'Modo invitado'}</strong><small>${authenticated ? 'Puedes realizar tu compra' : 'Explora el catálogo'}</small></span></div>
    </aside>
  `, 'catalog-screen');
}

async function maybePromptForWhatsapp(user) {
  if (!supabase || !user || sessionStorage.getItem('whatsappReminderDismissed') === '1') return;
  const { data: profile } = await supabase.from('profiles').select('whatsapp').eq('id', user.id).maybeSingle();
  if (profile?.whatsapp) return;
  renderWhatsappReminderModal();
}

function renderWhatsappReminderModal(preview = false) {
  document.querySelector('#whatsapp-reminder-modal')?.remove();
  document.querySelector('.phone')?.insertAdjacentHTML('beforeend', `<div class="whatsapp-reminder-modal" id="whatsapp-reminder-modal" data-preview="${preview ? 'true' : 'false'}" role="dialog" aria-modal="true" aria-labelledby="whatsapp-reminder-title"><div class="whatsapp-reminder-backdrop"></div><section class="whatsapp-reminder-card"><div class="whatsapp-reminder-heading"><div class="whatsapp-reminder-icon">${svgIcon('whatsapp')}</div><div><p class="eyebrow">COORDINEMOS TU ENTREGA</p><h2 id="whatsapp-reminder-title">Agrega tu WhatsApp</h2></div></div><p>Lo usaremos para hacer seguimiento de tu pedido y coordinar el envío contigo.</p><label for="whatsapp-reminder-input">Número de WhatsApp</label><input id="whatsapp-reminder-input" type="tel" inputmode="tel" autocomplete="tel" placeholder="+591 700 00000" /><p class="form-status" id="whatsapp-reminder-status" role="status" aria-live="polite"></p><button class="primary-button" type="button" data-action="save-whatsapp-reminder">Guardar número</button><button class="text-button" type="button" data-action="dismiss-whatsapp-reminder">Recordar más tarde</button></section></div>`);
}

function renderEmailVerificationModal(email, preview = false) {
  document.querySelector('#email-verification-modal')?.remove();
  document.querySelector('.phone')?.insertAdjacentHTML('beforeend', `<div class="email-verification-modal" id="email-verification-modal" data-preview="${preview ? 'true' : 'false'}" role="dialog" aria-modal="true" aria-labelledby="email-verification-title"><div class="email-verification-backdrop"></div><section class="email-verification-card"><div class="email-verification-icon">${svgIcon('mail')}</div><p class="eyebrow">UN PASO MÁS</p><h2 id="email-verification-title">Verifica tu correo</h2><p>Enviamos un enlace de verificación a:</p><strong class="verification-email">${escapeHtml(email)}</strong><p class="verification-help">Abre tu bandeja de entrada y pulsa el enlace para activar tu cuenta. Si no encuentras el mensaje, revisa la carpeta de <strong>Spam</strong> o <strong>Correo no deseado</strong>.</p><button class="primary-button" type="button" data-action="close-email-verification">Entendido</button></section></div>`);
}

async function saveWhatsappReminder() {
  const input = document.querySelector('#whatsapp-reminder-input');
  const status = document.querySelector('#whatsapp-reminder-status');
  const phone = normalizePhone(input?.value || '');
  if (!boliviaPhonePattern.test(phone)) { if (status) status.textContent = 'Ingresa un número boliviano válido.'; return; }
  if (document.querySelector('#whatsapp-reminder-modal')?.dataset.preview === 'true') { document.querySelector('#whatsapp-reminder-modal')?.remove(); return; }
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) { if (status) status.textContent = 'Tu sesión expiró. Inicia sesión nuevamente.'; return; }
  if (status) status.textContent = 'Guardando...';
  const { error } = await supabase.from('profiles').update({ whatsapp: phone, updated_at: new Date().toISOString() }).eq('id', data.session.user.id);
  if (error) { if (status) status.textContent = 'No se pudo guardar. Intenta nuevamente.'; return; }
  sessionStorage.removeItem('whatsappReminderDismissed');
  document.querySelector('#whatsapp-reminder-modal')?.remove();
}

function renderProductModal(productId) {
  const product = PRODUCTS.find((entry) => entry.id === productId);
  const phone = app.querySelector('.phone');
  if (!product || !phone) return;
  document.querySelector('#product-modal')?.remove();
  phone.insertAdjacentHTML('beforeend', `<div class="product-modal" id="product-modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title"><div class="product-modal-backdrop" data-action="close-product"></div><section class="product-modal-card"><button class="product-modal-close" type="button" data-action="close-product" aria-label="Cerrar detalles">${svgIcon('close')}</button><div class="product-image-stage" id="product-image-stage"><img class="product-modal-image" id="product-modal-image" src="${product.image}" alt="${escapeHtml(product.name)}" draggable="false" /><span class="zoom-hint">Mueve la imagen o usa los controles para ampliar</span></div><div class="zoom-controls" aria-label="Controles de imagen"><button type="button" data-action="zoom-out" aria-label="Alejar imagen">${svgIcon('minus')}</button><span id="zoom-level">100%</span><button type="button" data-action="zoom-in" aria-label="Acercar imagen">${svgIcon('plus')}</button><button class="zoom-reset" type="button" data-action="zoom-reset">Restablecer</button></div><div class="product-modal-content"><p class="eyebrow">DETALLES DEL PRODUCTO</p><h2 id="product-modal-title">${escapeHtml(product.name)}</h2><p class="product-modal-price">${formatPrice(product.price)}</p><h3>¿Qué lleva?</h3><ul>${product.ingredients.map((ingredient) => `<li>${escapeHtml(ingredient)}</li>`).join('')}</ul><button class="primary-button" type="button" data-action="add-from-modal" data-product-id="${product.id}">Agregar al carrito</button></div></section></div>`);
  setupProductImageViewer();
}

function setupProductImageViewer() {
  const stage = document.querySelector('#product-image-stage');
  const image = document.querySelector('#product-modal-image');
  if (!stage || !image) return;
  const state = { scale: 1, x: 0, y: 0, pointers: new Map(), pinchDistance: 0, pinchScale: 1, dragX: 0, dragY: 0 };
  productImageViewer = state;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const distance = () => {
    const points = [...state.pointers.values()];
    if (points.length < 2) return 0;
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
  };
  const apply = () => {
    const maxX = stage.clientWidth * (state.scale - 1) / 2;
    const maxY = stage.clientHeight * (state.scale - 1) / 2;
    state.x = clamp(state.x, -maxX, maxX);
    state.y = clamp(state.y, -maxY, maxY);
    image.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.scale})`;
    const zoomLevel = document.querySelector('#zoom-level');
    if (zoomLevel) zoomLevel.textContent = `${Math.round(state.scale * 100)}%`;
    image.classList.toggle('is-zoomed', state.scale > 1);
  };
  state.apply = apply;
  state.setZoom = (nextScale) => { state.scale = clamp(nextScale, 1, 3); if (state.scale === 1) { state.x = 0; state.y = 0; } apply(); };
  stage.addEventListener('pointerdown', (event) => {
    stage.setPointerCapture(event.pointerId);
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (state.pointers.size === 2) { state.pinchDistance = distance(); state.pinchScale = state.scale; }
    state.dragX = event.clientX - state.x;
    state.dragY = event.clientY - state.y;
  });
  stage.addEventListener('pointermove', (event) => {
    if (!state.pointers.has(event.pointerId)) return;
    state.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (state.pointers.size === 2 && state.pinchDistance) {
      state.setZoom(state.pinchScale * (distance() / state.pinchDistance));
    } else if (state.scale > 1) {
      state.x = event.clientX - state.dragX;
      state.y = event.clientY - state.dragY;
      apply();
    }
  });
  const releasePointer = (event) => { state.pointers.delete(event.pointerId); if (state.pointers.size < 2) state.pinchDistance = 0; };
  stage.addEventListener('pointerup', releasePointer);
  stage.addEventListener('pointercancel', releasePointer);
  stage.addEventListener('wheel', (event) => { event.preventDefault(); state.setZoom(state.scale + (event.deltaY < 0 ? .2 : -.2)); }, { passive: false });
  stage.addEventListener('dblclick', () => state.setZoom(state.scale > 1 ? 1 : 2));
  apply();
}

function closeProductModal() {
  productImageViewer = null;
  document.querySelector('#product-modal')?.remove();
}

function changeProductZoom(delta) {
  productImageViewer?.setZoom(productImageViewer.scale + delta);
}

function resetProductZoom() {
  productImageViewer?.setZoom(1);
}

function renderCart(authenticated = false) {
  const details = cartDetails();
  const items = details.length ? details.map(({ product, quantity }) => `
    <article class="cart-item"><div class="product-art cart-art"><img src="${product.image}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async" /></div><div class="cart-item-info"><h2>${escapeHtml(product.name)}</h2><strong>${formatPrice(product.price * quantity)}</strong><div class="quantity-control"><button type="button" data-action="decrease-item" data-product-id="${product.id}" aria-label="Disminuir cantidad">${svgIcon('minus')}</button><span>${quantity}</span><button type="button" data-action="increase-item" data-product-id="${product.id}" aria-label="Aumentar cantidad">${svgIcon('plus')}</button></div></div><button class="remove-button" type="button" data-action="remove-item" data-product-id="${product.id}" aria-label="Quitar ${escapeHtml(product.name)}">${svgIcon('close')}</button></article>
  `).join('') : `<div class="empty-cart"><div class="empty-cart-icon" aria-hidden="true">${svgIcon('cart')}</div><h2>Tu carrito está vacío</h2><p>Agrega un waffle desde el menú para verlo aquí.</p></div>`;
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back-catalog">${svgIcon('arrowLeft')}&nbsp; Volver al menú</button>
    <div class="cart-heading"><p class="eyebrow">TU PEDIDO</p><h1>Mi carrito</h1><p>${details.length ? `${cartCount()} producto(s) seleccionados` : 'Todavía no agregaste productos.'}</p></div>
    <div class="cart-list">${items}</div>
    <div class="cart-summary"><div><span>Subtotal</span><strong>${formatPrice(cartTotal())}</strong></div><small>El costo de entrega se coordina después.</small></div>
    <p class="form-status" id="cart-status" role="status" aria-live="polite"></p>
    <button class="primary-button form-submit" type="button" data-action="checkout" ${details.length ? '' : 'disabled'}>Continuar con el pedido</button>
    ${authenticated ? '' : '<p class="form-legal">Para continuar con la compra necesitas iniciar sesión.</p>'}
  `, 'catalog-screen cart-screen');
}

function renderPayment(authenticated = false) {
  const details = cartDetails();
  if (!details.length) return renderCart(authenticated);
  const total = cartTotal();
  const summary = details.map(({ product, quantity }) => `<li><span>${quantity} × ${escapeHtml(product.name)}</span><strong>${formatPrice(product.price * quantity)}</strong></li>`).join('');
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back-cart">${svgIcon('arrowLeft')}&nbsp; Volver al carrito</button>
    <div class="payment-heading"><p class="eyebrow">PASO 2 DE 2</p><h1>Paga por QR</h1><p>Escanea el QR del BCP con tu aplicación bancaria y paga el monto exacto.</p></div>
    <div class="payment-card"><div class="payment-amount"><span>Total a pagar</span><strong>${formatPrice(total)}</strong></div><div class="qr-frame"><img src="./assets/productos-webp/qr-bcp.webp" alt="Código QR estático de Chiqui Waffles para realizar el pago" /></div><p class="qr-help">Después de pagar, guarda la captura o comprobante de la transferencia.</p></div>
    <ul class="payment-summary">${summary}</ul>
    <form class="receipt-form" id="receipt-form" novalidate><label class="upload-box" for="receipt-file"><span class="upload-icon" aria-hidden="true">↑</span><strong>Subir comprobante</strong><small>JPG, PNG, WEBP o PDF · máximo 5 MB</small><input id="receipt-file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" capture="environment" required /></label><p class="selected-file" id="selected-file" aria-live="polite">Todavía no seleccionaste un archivo.</p><p class="form-status" id="receipt-status" role="status" aria-live="polite"></p><button class="primary-button form-submit" type="submit">Enviar comprobante</button></form>
    <p class="payment-note">Tu pedido quedará pendiente de revisión hasta que confirmemos el pago en la cuenta del negocio.</p>
  `, 'catalog-screen payment-screen');
  const fileInput = document.querySelector('#receipt-file');
  fileInput.addEventListener('change', () => {
    const file = fileInput.files?.[0];
    setStatus('#selected-file', file ? `Archivo seleccionado: ${file.name}` : 'Todavía no seleccionaste un archivo.');
  });
}

function renderDeliveryLocation(orderId) {
  pendingDeliveryCoordinates = null;
  deliveryMap?.remove();
  deliveryMap = null;
  deliveryMarker = null;
  app.innerHTML = frame(`
    <div class="delivery-heading"><p class="eyebrow">ÚLTIMO PASO</p><h1>¿Dónde te entregamos?</h1><p>Comparte tu ubicación para que podamos coordinar la entrega de tu pedido.</p></div>
    <div class="location-card"><div class="location-icon" aria-hidden="true">⌖</div><div><strong>Usar mi ubicación actual</strong><p>Podrás revisar y mover el punto antes de guardar.</p></div><button class="secondary-button compact-button" type="button" data-action="get-location">Permitir ubicación</button></div>
    <div class="location-map-wrap" id="location-map-wrap" hidden><div id="delivery-map" class="delivery-map" role="application" aria-label="Mapa para ajustar la ubicación de entrega"></div><p class="map-hint">Arrastra el marcador hasta el lugar exacto de entrega.</p></div>
    <form class="delivery-form" id="delivery-form" novalidate><div class="field-group"><label for="delivery-address">Dirección o zona <span aria-hidden="true">*</span></label><input id="delivery-address" type="text" autocomplete="street-address" placeholder="Ej. Sopocachi, calle 20" required minlength="5" /><small>Escribe una referencia para que el repartidor te encuentre.</small></div><div class="field-group"><label for="delivery-notes">Referencia adicional <span class="optional-label">(opcional)</span></label><textarea id="delivery-notes" rows="3" placeholder="Ej. Casa con puerta azul, cerca de la plaza..."></textarea></div><p class="form-status location-status" id="location-status" role="status" aria-live="polite"></p><p class="form-status" id="delivery-status" role="status" aria-live="polite"></p><button class="primary-button" type="submit">Guardar ubicación y continuar</button></form>
    <p class="payment-note">Tu comprobante ya fue recibido. La ubicación se asociará a la referencia ${escapeHtml(orderId.slice(0, 8).toUpperCase())}.</p>
  `, 'catalog-screen delivery-screen');
  document.querySelector('.delivery-screen').dataset.orderId = orderId;
}

function showDeliveryMap(latitude, longitude) {
  const mapWrap = document.querySelector('#location-map-wrap');
  if (!mapWrap) return;
  mapWrap.hidden = false;
  window.setTimeout(() => {
    const point = [latitude, longitude];
    if (!deliveryMap) {
      deliveryMap = L.map('delivery-map', { zoomControl: false, attributionControl: true }).setView(point, 17);
      L.control.zoom({ position: 'bottomright' }).addTo(deliveryMap);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap' }).addTo(deliveryMap);
      deliveryMarker = L.marker(point, { draggable: true, icon: L.divIcon({ className: 'delivery-marker', html: '<span>⌖</span>', iconSize: [42, 42], iconAnchor: [21, 38] }) }).addTo(deliveryMap);
      deliveryMarker.on('dragend', () => {
        const position = deliveryMarker.getLatLng();
        pendingDeliveryCoordinates = { latitude: position.lat, longitude: position.lng };
        setStatus('#location-status', 'Ubicación ajustada. Revisa el punto y guarda cuando esté correcto.');
      });
    } else {
      deliveryMap.setView(point, Math.max(deliveryMap.getZoom(), 17));
      deliveryMarker.setLatLng(point);
    }
    deliveryMap.invalidateSize();
  }, 0);
}

function requestDeliveryLocation() {
  if (!navigator.geolocation) { setStatus('#location-status', 'Tu navegador no permite obtener la ubicación. Puedes escribir la dirección manualmente.'); return; }
  setStatus('#location-status', 'Solicitando ubicación...');
  navigator.geolocation.getCurrentPosition((position) => {
    pendingDeliveryCoordinates = { latitude: position.coords.latitude, longitude: position.coords.longitude };
    showDeliveryMap(position.coords.latitude, position.coords.longitude);
    setStatus('#location-status', 'Ubicación capturada. Revisa el mapa y mueve el marcador si hace falta.');
  }, () => {
    setStatus('#location-status', 'No pudimos acceder a tu ubicación. Puedes escribir la dirección manualmente.');
  }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 });
}

async function handleDeliverySave(form) {
  const status = form.querySelector('#delivery-status');
  const address = form.querySelector('#delivery-address');
  const notes = form.querySelector('#delivery-notes');
  const orderId = document.querySelector('.delivery-screen')?.dataset?.orderId;
  address.setCustomValidity(address.value.trim().length >= 5 ? '' : 'Escribe una dirección o zona válida.');
  if (!form.reportValidity()) { status.textContent = 'Completa la dirección o zona de entrega.'; return; }
  if (!orderId) { status.textContent = 'No encontramos la referencia del pedido.'; return; }
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) { status.textContent = 'Tu sesión expiró. Inicia sesión nuevamente.'; return; }
  status.textContent = 'Guardando ubicación...';
  const payload = { delivery_address: address.value.trim(), delivery_notes: notes.value.trim() || null, delivery_latitude: pendingDeliveryCoordinates?.latitude || null, delivery_longitude: pendingDeliveryCoordinates?.longitude || null, location_status: pendingDeliveryCoordinates ? 'provided' : 'manual' };
  const { error } = await supabase.from('orders').update(payload).eq('id', orderId).eq('user_id', user.id);
  if (error) { status.textContent = 'No se pudo guardar la ubicación. Intenta nuevamente.'; return; }
  renderPaymentSuccess(orderId);
}

function renderPaymentSuccess(orderId) {
  app.innerHTML = frame(`
    <div class="success-state"><div class="success-icon" aria-hidden="true">✓</div><p class="eyebrow">PEDIDO RECIBIDO</p><h1>Todo listo</h1><p>Guardamos tu comprobante y la ubicación de entrega. Revisaremos el pago y te avisaremos cuando el pedido quede confirmado.</p><div class="order-reference"><span>Referencia</span><strong>${escapeHtml(orderId.slice(0, 8).toUpperCase())}</strong></div><button class="primary-button" type="button" data-action="back-catalog">Volver al menú</button></div>
  `, 'success-screen');
}

async function handleReceiptUpload(form) {
  const status = form.querySelector('#receipt-status');
  const file = form.querySelector('#receipt-file').files?.[0];
  if (!file) { status.textContent = 'Selecciona el comprobante antes de continuar.'; return; }
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
  if (!allowedTypes.includes(file.type)) { status.textContent = 'El archivo debe ser JPG, PNG, WEBP o PDF.'; return; }
  if (file.size > 5 * 1024 * 1024) { status.textContent = 'El comprobante no puede superar 5 MB.'; return; }
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  const cart = getCart();
  if (!user) { status.textContent = 'Tu sesión expiró. Inicia sesión nuevamente.'; return; }
  if (!cart.length) { status.textContent = 'Tu carrito está vacío.'; return; }
  status.textContent = 'Guardando pedido y comprobante...';
  const subtotal = cartTotal(cart);
  const { data: order, error: orderError } = await supabase.from('orders').insert({ user_id: user.id, subtotal, total: subtotal, status: 'pending', payment_status: 'pending_review' }).select('id').single();
  if (orderError || !order) { status.textContent = 'No se pudo crear el pedido. Intenta nuevamente.'; return; }
  const items = cartDetails(cart).map(({ product, quantity }) => ({ order_id: order.id, product_id: product.id, product_name: product.name, quantity, unit_price: product.price, total: product.price * quantity }));
  const { error: itemsError } = await supabase.from('order_items').insert(items);
  if (itemsError) { status.textContent = 'No se pudieron guardar los productos del pedido.'; return; }
  const extension = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const storagePath = `${user.id}/${order.id}.${extension}`;
  const { error: uploadError } = await supabase.storage.from('payment-receipts').upload(storagePath, file, { contentType: file.type, upsert: false });
  if (uploadError) { status.textContent = 'No se pudo subir el comprobante. Intenta nuevamente.'; return; }
  const { error: receiptError } = await supabase.from('payment_receipts').insert({ order_id: order.id, user_id: user.id, amount: subtotal, storage_path: storagePath, status: 'pending_review' });
  if (receiptError) { status.textContent = 'El archivo subió, pero no se pudo registrar el comprobante.'; return; }
  saveCart([]);
  renderDeliveryLocation(order.id);
}

async function renderProfile() {
  if (!supabase) return renderAuthChoice();
  const { data: sessionData } = await supabase.auth.getSession();
  const user = sessionData.session?.user;
  if (!user) return renderAuthChoice();
  const { data: profile } = await supabase.from('profiles').select('full_name, email, whatsapp').eq('id', user.id).maybeSingle();
  const fullName = profile?.full_name || user.user_metadata?.full_name || '';
  const whatsapp = profile?.whatsapp || user.user_metadata?.whatsapp || '';
  const email = user.email || profile?.email || '';
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back-catalog">${svgIcon('arrowLeft')}&nbsp; Volver</button>
    <div class="profile-heading"><div class="profile-avatar" aria-hidden="true">${escapeHtml((fullName || email || 'C').trim().charAt(0).toUpperCase())}</div><p class="eyebrow">MI CUENTA</p><h1>Mi perfil</h1><p>Actualiza tus datos para coordinar tus pedidos.</p></div>
    <form class="profile-form" id="profile-form" novalidate>
      <div class="field-group"><label for="profile-full-name">Nombre completo <span aria-hidden="true">*</span></label><input id="profile-full-name" type="text" autocomplete="name" value="${escapeHtml(fullName)}" required minlength="2" /></div>
      <div class="field-group"><label for="profile-whatsapp">Teléfono de WhatsApp <span aria-hidden="true">*</span></label><input id="profile-whatsapp" type="tel" inputmode="tel" autocomplete="tel" value="${escapeHtml(whatsapp)}" placeholder="+591 700 00000" required /><small>Lo usamos para coordinar la entrega y darte soporte.</small></div>
      <div class="field-group"><label for="profile-email">Correo electrónico</label><input id="profile-email" type="email" value="${escapeHtml(email)}" readonly aria-describedby="profile-email-help" /><small id="profile-email-help">El correo identifica tu cuenta y no se puede editar aquí.</small></div>
      <p class="form-status" id="profile-status" role="status" aria-live="polite"></p><button class="primary-button form-submit" type="submit">Guardar cambios</button>
    </form>
  `, 'auth form-screen profile-screen');
}

async function handleProfileSave(form) {
  const status = form.querySelector('#profile-status');
  const fullName = form.querySelector('#profile-full-name');
  const whatsapp = form.querySelector('#profile-whatsapp');
  fullName.setCustomValidity(hasSuspiciousInput(fullName.value) ? 'Revisa el nombre antes de continuar.' : '');
  whatsapp.setCustomValidity(boliviaPhonePattern.test(normalizePhone(whatsapp.value)) ? '' : 'Ingresa un número móvil boliviano válido.');
  if (!form.reportValidity()) { status.textContent = 'Revisa los campos marcados antes de continuar.'; return; }
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) { status.textContent = 'Tu sesión expiró. Inicia sesión nuevamente.'; return; }
  status.textContent = 'Guardando cambios...';
  const { error } = await supabase.from('profiles').update({ full_name: fullName.value.trim(), whatsapp: normalizePhone(whatsapp.value), updated_at: new Date().toISOString() }).eq('id', data.session.user.id);
  if (error) { status.textContent = 'No se pudo actualizar el perfil. Intenta nuevamente.'; return; }
  status.textContent = 'Perfil actualizado correctamente.';
}

function attachSignupValidation() {
  const form = document.querySelector('#signup-form');
  const fullName = form.querySelector('#full-name'); const email = form.querySelector('#email'); const whatsapp = form.querySelector('#whatsapp'); const password = form.querySelector('#password'); const confirmation = form.querySelector('#password-confirmation');
  const setSuspiciousValidity = (input) => input.setCustomValidity(hasSuspiciousInput(input.value) ? 'Revisa este campo antes de continuar.' : '');
  [fullName, email].forEach((input) => { input.addEventListener('blur', () => setSuspiciousValidity(input)); input.addEventListener('input', () => input.setCustomValidity('')); });
  whatsapp.addEventListener('blur', () => whatsapp.setCustomValidity(boliviaPhonePattern.test(normalizePhone(whatsapp.value)) ? '' : 'Ingresa un número móvil boliviano válido.'));
  whatsapp.addEventListener('input', () => whatsapp.setCustomValidity(''));
  const syncPassword = () => { password.setCustomValidity(Object.values(validatePassword(password.value)).every(Boolean) || !password.value ? '' : 'Usa 8 caracteres, una mayúscula, un número, un carácter especial y evita 4 números consecutivos.'); confirmation.setCustomValidity(confirmation.value && confirmation.value !== password.value ? 'Las contraseñas no coinciden.' : ''); };
  password.addEventListener('input', syncPassword); confirmation.addEventListener('input', syncPassword);
}

async function syncProfile(user, profile = {}) {
  if (!supabase || !user) return;
  const pending = JSON.parse(sessionStorage.getItem('pendingProfile') || '{}');
  const { data: existing } = await supabase.from('profiles').select('full_name, email, whatsapp').eq('id', user.id).maybeSingle();
  const payload = {
    id: user.id,
    email: profile.email || pending.email || existing?.email || user.email || '',
    full_name: profile.full_name || pending.full_name || existing?.full_name || user.user_metadata?.full_name || '',
    whatsapp: profile.whatsapp || pending.whatsapp || existing?.whatsapp || user.user_metadata?.whatsapp || '',
  };
  const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
  if (!error) sessionStorage.removeItem('pendingProfile');
}

async function handleSignup(form) {
  const status = form.querySelector('#signup-status');
  if (!supabaseConfigured) { status.textContent = 'Falta configurar Supabase en el entorno de ejecución.'; return; }
  const fullName = form.querySelector('#full-name'); const email = form.querySelector('#email'); const whatsapp = form.querySelector('#whatsapp'); const password = form.querySelector('#password'); const confirmation = form.querySelector('#password-confirmation');
  fullName.setCustomValidity(hasSuspiciousInput(fullName.value) ? 'Revisa el nombre.' : ''); email.setCustomValidity(hasSuspiciousInput(email.value) ? 'Revisa el correo.' : ''); whatsapp.setCustomValidity(boliviaPhonePattern.test(normalizePhone(whatsapp.value)) ? '' : 'Ingresa un número móvil boliviano válido.'); password.setCustomValidity(Object.values(validatePassword(password.value)).every(Boolean) ? '' : 'La contraseña no cumple las reglas.'); confirmation.setCustomValidity(confirmation.value === password.value ? '' : 'Las contraseñas no coinciden.');
  if (!form.reportValidity()) { status.textContent = 'Revisa los campos marcados antes de continuar.'; return; }
  status.textContent = 'Creando tu cuenta...';
  const cleanEmail = email.value.trim().toLowerCase(); const cleanProfile = { full_name: fullName.value.trim(), whatsapp: normalizePhone(whatsapp.value), email: cleanEmail };
  const { data, error } = await supabase.auth.signUp({ email: cleanEmail, password: password.value, options: { data: cleanProfile, emailRedirectTo: window.location.origin } });
  if (error) { status.textContent = error.message.includes('already registered') ? 'Ese correo ya está registrado. Prueba iniciar sesión.' : error.message; return; }
  sessionStorage.setItem('pendingProfile', JSON.stringify(cleanProfile));
  if (data.session && data.user) { await syncProfile(data.user, cleanProfile); renderGuestHome(true); return; }
  status.textContent = 'Cuenta creada. Revisa tu correo y confirma la cuenta antes de iniciar sesión.';
  renderEmailVerificationModal(cleanEmail);
}

async function handleLogin(form) {
  const status = form.querySelector('#login-status');
  if (!supabaseConfigured) { status.textContent = 'Falta configurar Supabase en el entorno de ejecución.'; return; }
  if (!form.reportValidity()) { status.textContent = 'Revisa tu correo y contraseña.'; return; }
  status.textContent = 'Iniciando sesión...'; const email = form.querySelector('#login-email').value.trim().toLowerCase(); const password = form.querySelector('#login-password').value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) { status.textContent = error.message.includes('Email not confirmed') ? 'Primero confirma tu correo electrónico.' : 'Correo o contraseña incorrectos.'; return; }
  await syncProfile(data.user); renderGuestHome(true); await maybePromptForWhatsapp(data.user);
}

async function handleResetPassword() {
  if (!supabase) return setStatus('#login-status', 'Supabase aún no está configurado.');
  const email = document.querySelector('#login-email')?.value.trim().toLowerCase();
  if (!email) return setStatus('#login-status', 'Escribe tu correo y luego pulsa “Olvidé mi contraseña”.');
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  setStatus('#login-status', error ? error.message : 'Te enviamos un enlace para recuperar tu contraseña.');
}

async function handleFacebookLogin() {
  if (!supabase) {
    setStatus('#auth-status', 'Supabase aún no está configurado.');
    return;
  }
  setStatus('#auth-status', 'Abriendo Facebook...');
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'facebook',
    options: { redirectTo: window.location.origin },
  });
  if (error) setStatus('#auth-status', error.message);
}

async function handleLogout() {
  if (supabase) await supabase.auth.signOut();
  pendingDeliveryCoordinates = null;
  renderSplash();
}

async function hasActiveSession() {
  if (!supabase) return false;
  const { data } = await supabase.auth.getSession();
  return Boolean(data.session);
}

function sanitizeAuthUrl() {
  const url = new URL(window.location.href);
  const authKeys = new Set(['access_token', 'refresh_token', 'expires_at', 'expires_in', 'token_type', 'type', 'code', 'token_hash', 'provider_token', 'provider_refresh_token', 'error', 'error_code', 'error_description']);
  let changed = false;
  for (const key of [...url.searchParams.keys()]) {
    if (authKeys.has(key)) { url.searchParams.delete(key); changed = true; }
  }
  if (url.hash) {
    const hashParams = new URLSearchParams(url.hash.slice(1));
    for (const key of [...hashParams.keys()]) {
      if (authKeys.has(key)) { changed = true; break; }
    }
    if (changed) url.hash = '';
  }
  if (changed) window.history.replaceState({}, document.title, `${url.pathname}${url.search}`);
}

async function bootstrapApp() {
  const localEmailVerificationPreview = ['localhost', '127.0.0.1'].includes(window.location.hostname) && new URLSearchParams(window.location.search).get('test-email-verification') === '1';
  if (localEmailVerificationPreview) {
    renderCreateAccount();
    window.setTimeout(() => renderEmailVerificationModal('cliente@ejemplo.com', true), 350);
    return;
  }
  const localWhatsappPreview = ['localhost', '127.0.0.1'].includes(window.location.hostname) && new URLSearchParams(window.location.search).get('test-whatsapp-reminder') === '1';
  if (localWhatsappPreview) {
    renderSplash();
    window.setTimeout(() => { renderGuestHome(false); renderWhatsappReminderModal(true); }, 1300);
    return;
  }
  if (!supabase) return renderSplash();
  const { data } = await supabase.auth.getSession();
  sanitizeAuthUrl();
  if (data.session) {
    await syncProfile(data.session.user);
    return renderGuestHome(true);
  }
  renderSplash();
}

app.addEventListener('click', async (event) => {
  const target = event.target.closest('[data-action]');
  const action = target?.dataset.action;
  if (!action) return;
  if (action === 'carousel-prev') updateCarousel(Number(document.querySelector('[data-carousel-index]')?.dataset.carouselIndex || 0) - 1);
  if (action === 'carousel-next') updateCarousel(Number(document.querySelector('[data-carousel-index]')?.dataset.carouselIndex || 0) + 1);
  if (action === 'carousel-goto') updateCarousel(Number(target.dataset.slideIndex || 0));
  if (action === 'start') renderAuthChoice();
  if (action === 'back') renderWelcome();
  if (action === 'back-auth') renderAuthChoice();
  if (action === 'back-catalog') renderGuestHome(await hasActiveSession());
  if (action === 'back-cart') renderCart(await hasActiveSession());
  if (action === 'create-account') renderCreateAccount();
  if (action === 'login') renderLogin();
  if (action === 'facebook-login') await handleFacebookLogin();
  if (action === 'guest') renderGuestHome(false);
  if (action === 'open-menu') { document.querySelector('#side-drawer')?.classList.add('open'); document.querySelector('.drawer-backdrop')?.classList.add('open'); document.querySelector('#side-drawer')?.setAttribute('aria-hidden', 'false'); }
  if (action === 'close-menu') { document.querySelector('#side-drawer')?.classList.remove('open'); document.querySelector('.drawer-backdrop')?.classList.remove('open'); document.querySelector('#side-drawer')?.setAttribute('aria-hidden', 'true'); }
  if (action === 'profile') await renderProfile();
  if (action === 'cart') renderCart(await hasActiveSession());
  if (action === 'logout') await handleLogout();
  if (action === 'save-whatsapp-reminder') await saveWhatsappReminder();
  if (action === 'dismiss-whatsapp-reminder') { sessionStorage.setItem('whatsappReminderDismissed', '1'); document.querySelector('#whatsapp-reminder-modal')?.remove(); }
  if (action === 'close-email-verification') document.querySelector('#email-verification-modal')?.remove();
  if (action === 'view-product') renderProductModal(target.dataset.productId);
  if (action === 'close-product') closeProductModal();
  if (action === 'zoom-in') changeProductZoom(.25);
  if (action === 'zoom-out') changeProductZoom(-.25);
  if (action === 'zoom-reset') resetProductZoom();
  if (action === 'add-from-modal') { addToCart(target.dataset.productId); closeProductModal(); updateCatalogCartUI(target.dataset.productId); }
  if (action === 'add-product') { addToCart(target.dataset.productId); updateCatalogCartUI(target.dataset.productId); }
  if (action === 'increase-item') { changeCartQuantity(target.dataset.productId, 1); renderCart(await hasActiveSession()); }
  if (action === 'decrease-item') { changeCartQuantity(target.dataset.productId, -1); renderCart(await hasActiveSession()); }
  if (action === 'remove-item') { removeFromCart(target.dataset.productId); renderCart(await hasActiveSession()); }
  if (action === 'checkout') {
    if (!await hasActiveSession()) setStatus('#cart-status', 'Para continuar con la compra necesitas iniciar sesión.');
    else renderPayment(true);
  }
  if (action === 'get-location') requestDeliveryLocation();
  if (action === 'account') renderAuthChoice();
  if (action === 'require-auth') setStatus('#catalog-status', 'Para comprar necesitas iniciar sesión o crear una cuenta.');
  if (action === 'reset-password') await handleResetPassword();
});

app.addEventListener('keydown', async (event) => {
  if (event.key === 'Escape' && document.querySelector('#product-modal')) { closeProductModal(); return; }
  const card = event.target.closest('.product-card[data-action="view-product"]');
  if (event.target.closest('[data-action="add-product"]')) return;
  if (!card || (event.key !== 'Enter' && event.key !== ' ')) return;
  event.preventDefault();
  renderProductModal(card.dataset.productId);
});

app.addEventListener('submit', async (event) => {
  const signup = event.target.closest('#signup-form'); const login = event.target.closest('#login-form'); const profile = event.target.closest('#profile-form'); const receipt = event.target.closest('#receipt-form'); const delivery = event.target.closest('#delivery-form'); if (!signup && !login && !profile && !receipt && !delivery) return; event.preventDefault(); if (signup) await handleSignup(signup); if (login) await handleLogin(login); if (profile) await handleProfileSave(profile); if (receipt) await handleReceiptUpload(receipt); if (delivery) await handleDeliverySave(delivery);
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}));
bootstrapApp();
