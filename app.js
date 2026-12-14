import { createClient } from '@supabase/supabase-js';

const app = document.querySelector('#app');
let deferredInstallPrompt = null;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const supabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
const supabase = supabaseConfigured ? createClient(supabaseUrl, supabasePublishableKey) : null;

const suspiciousInputPattern = /(?:--|;|\/\*|\*\/|\b(?:select|insert|update|delete|drop|union|alter|create|truncate)\b)/i;
const ascendingOrDescendingDigits = /(?:0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|6543|5432|4321|3210)/;
const boliviaPhonePattern = /^(?:\+?591)?[67]\d{7}$/;
const icon = (letter, className = '') => `<span class="provider-icon ${className}" aria-hidden="true">${letter}</span>`;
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

function renderSplash() {
  app.innerHTML = frame(`
    <span class="decor one" aria-hidden="true"></span><span class="decor two" aria-hidden="true"></span>
    <span class="decor three" aria-hidden="true"></span><span class="decor four" aria-hidden="true"></span>
    <div class="brand-lockup"><img class="brand-image splash-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" /></div>
    <div class="loading-copy"><p>Preparando algo delicioso...</p><div class="progress" role="progressbar" aria-label="Cargando Chiqui Waffles"><span></span></div><small>Hecho con cariño, servido con alegría</small></div>
  `, 'splash');
  window.setTimeout(async () => {
    if (!supabase) return renderWelcome();
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      await syncProfile(data.session.user);
      return renderGuestHome(true);
    }
    renderWelcome();
  }, 1200);
}

function renderWelcome(mode = 'guest') {
  const headline = mode === 'session' ? 'Qué bueno verte<br />de nuevo' : 'Un momento dulce<br />para ti';
  app.innerHTML = frame(`
    <div class="top-brand"><img class="brand-image welcome-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" /></div>
    <div class="hero"><div class="waffle-logo" aria-hidden="true"></div><h1>${headline}</h1><p>Waffles calientitos, toppings deliciosos y mucho cariño en cada pedido.</p></div>
    <div><button class="primary-button" type="button" data-action="start">Comenzar</button><p class="tagline">Pide fácil · Disfruta más</p></div>
  `, 'welcome');
}

function renderAuthChoice() {
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back">‹&nbsp; Volver</button>
    <div class="auth-heading"><img class="brand-image compact-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" /><h1>¿Cómo quieres<br />continuar?</h1><p>Crea una cuenta para comprar o entra como invitado para mirar el catálogo.</p></div>
    <div class="choice-stack">
      <button class="choice primary" type="button" data-action="create-account"><span class="provider-icon" aria-hidden="true">+</span><span><span class="choice-title">Crear una cuenta</span><span class="choice-subtitle">Regístrate con tu correo electrónico</span></span><span class="choice-arrow" aria-hidden="true">›</span></button>
      <button class="choice" type="button" data-action="login">${icon('↪', 'login-icon')}<span><span class="choice-title">Iniciar sesión</span><span class="choice-subtitle">Usa tu correo y contraseña</span></span><span class="choice-arrow" aria-hidden="true">›</span></button>
      <button class="choice" type="button" data-action="facebook-login">${icon('f', 'facebook-icon')}<span><span class="choice-title">Continuar con Facebook</span><span class="choice-subtitle">Accede con tu cuenta de Facebook</span></span><span class="choice-arrow" aria-hidden="true">›</span></button>
      <button class="choice guest-choice" type="button" data-action="guest">${icon('◌', 'guest-icon')}<span><span class="choice-title">Continuar como invitado</span><span class="choice-subtitle">Explora la app; necesitarás cuenta para comprar</span></span><span class="choice-arrow" aria-hidden="true">›</span></button>
    </div>
    <p class="auth-status" id="auth-status" role="status" aria-live="polite"></p>
    <p class="trust-note">El correo sirve para verificar tu cuenta y recuperar el acceso. El WhatsApp coordina la entrega.</p>
  `, 'auth');
}

function renderCreateAccount() {
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back-auth">‹&nbsp; Volver</button>
    <div class="auth-heading form-heading"><img class="brand-image compact-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" /><h1>Crear una cuenta</h1><p>Completa tus datos para comprar y coordinar la entrega por WhatsApp.</p></div>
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
    <button class="back-button" type="button" data-action="back-auth">‹&nbsp; Volver</button>
    <div class="auth-heading form-heading"><img class="brand-image compact-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" /><h1>Iniciar sesión</h1><p>Entra para continuar con tus compras y pedidos.</p></div>
    <form class="signup-form" id="login-form" novalidate>
      <div class="field-group"><label for="login-email">Correo electrónico <span aria-hidden="true">*</span></label><input id="login-email" type="email" autocomplete="email" placeholder="tu@correo.com" required /></div>
      <div class="field-group"><label for="login-password">Contraseña <span aria-hidden="true">*</span></label><input id="login-password" type="password" autocomplete="current-password" placeholder="Tu contraseña" required minlength="8" /></div>
      <p class="form-status" id="login-status" role="status" aria-live="polite"></p><button class="primary-button form-submit" type="submit">Entrar</button><button class="text-button" type="button" data-action="reset-password">Olvidé mi contraseña</button>
    </form>
  `, 'auth form-screen');
}

function renderGuestHome(authenticated = false) {
  app.innerHTML = frame(`
    <div class="guest-header"><button class="menu-button" type="button" data-action="open-menu" aria-label="Abrir menú" aria-expanded="false">☰</button><img class="brand-image compact-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" /><span class="guest-badge">${authenticated ? 'Sesión iniciada' : 'Modo invitado'}</span></div>
    <div class="catalog-heading"><p class="eyebrow">MENÚ DE HOY</p><h1>Elige tu momento dulce</h1><p>Explora nuestros waffles. Para comprar tendrás que iniciar sesión.</p></div>
    <div class="product-list">
      <article class="product-card"><div class="product-art waffle-art" aria-hidden="true">🧇</div><div><h2>Waffle clásico</h2><p>Con azúcar impalpable y miel.</p><strong>Bs. 18</strong></div><button type="button" class="small-button" data-action="require-auth">Comprar</button></article>
      <article class="product-card"><div class="product-art waffle-art" aria-hidden="true">🧇</div><div><h2>Waffle frutal</h2><p>Frutilla, banana y crema.</p><strong>Bs. 25</strong></div><button type="button" class="small-button" data-action="require-auth">Comprar</button></article>
    </div>
    <p class="form-status catalog-status" id="catalog-status" role="status" aria-live="polite"></p><button class="secondary-button" type="button" data-action="account">${authenticated ? 'Ver mi cuenta' : 'Iniciar sesión para comprar'}</button>
    <div class="drawer-backdrop" data-action="close-menu" aria-hidden="true"></div>
    <aside class="side-drawer" id="side-drawer" aria-label="Menú lateral" aria-hidden="true">
      <div class="drawer-header"><div><p class="eyebrow">CHiqui WAFFLES</p><h2>Menú</h2></div><button class="drawer-close" type="button" data-action="close-menu" aria-label="Cerrar menú">×</button></div>
      <nav class="drawer-nav"><button class="drawer-item active" type="button" data-action="profile">${icon('◉', 'drawer-icon')}<span><strong>Perfil</strong><small>Nombre, WhatsApp y correo</small></span><span aria-hidden="true">›</span></button></nav>
      <p class="drawer-note">El correo se mantiene intacto porque identifica tu cuenta.</p>
    </aside>
  `, 'catalog-screen');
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
    <button class="back-button" type="button" data-action="back-catalog">‹&nbsp; Volver</button>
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
  const payload = { id: user.id, email: user.email || profile.email || '', full_name: profile.full_name || pending.full_name || user.user_metadata?.full_name || '', whatsapp: profile.whatsapp || pending.whatsapp || user.user_metadata?.whatsapp || '' };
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
}

async function handleLogin(form) {
  const status = form.querySelector('#login-status');
  if (!supabaseConfigured) { status.textContent = 'Falta configurar Supabase en el entorno de ejecución.'; return; }
  if (!form.reportValidity()) { status.textContent = 'Revisa tu correo y contraseña.'; return; }
  status.textContent = 'Iniciando sesión...'; const email = form.querySelector('#login-email').value.trim().toLowerCase(); const password = form.querySelector('#login-password').value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) { status.textContent = error.message.includes('Email not confirmed') ? 'Primero confirma tu correo electrónico.' : 'Correo o contraseña incorrectos.'; return; }
  await syncProfile(data.user); renderGuestHome(true);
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

app.addEventListener('click', async (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (action === 'start') renderAuthChoice(); if (action === 'back') renderWelcome(); if (action === 'back-auth') renderAuthChoice(); if (action === 'back-catalog') renderGuestHome(true); if (action === 'create-account') renderCreateAccount(); if (action === 'login') renderLogin(); if (action === 'facebook-login') await handleFacebookLogin(); if (action === 'guest') renderGuestHome(false); if (action === 'open-menu') { document.querySelector('#side-drawer')?.classList.add('open'); document.querySelector('.drawer-backdrop')?.classList.add('open'); document.querySelector('#side-drawer')?.setAttribute('aria-hidden', 'false'); } if (action === 'close-menu') { document.querySelector('#side-drawer')?.classList.remove('open'); document.querySelector('.drawer-backdrop')?.classList.remove('open'); document.querySelector('#side-drawer')?.setAttribute('aria-hidden', 'true'); } if (action === 'profile') await renderProfile(); if (action === 'account') renderAuthChoice(); if (action === 'require-auth') setStatus('#catalog-status', 'Para comprar necesitas iniciar sesión o crear una cuenta.'); if (action === 'reset-password') await handleResetPassword();
});

app.addEventListener('submit', async (event) => {
  const signup = event.target.closest('#signup-form'); const login = event.target.closest('#login-form'); const profile = event.target.closest('#profile-form'); if (!signup && !login && !profile) return; event.preventDefault(); if (signup) await handleSignup(signup); if (login) await handleLogin(login); if (profile) await handleProfileSave(profile);
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault(); deferredInstallPrompt = event; const install = document.createElement('button'); install.className = 'install-button'; install.type = 'button'; install.textContent = 'Instalar app';
  install.addEventListener('click', async () => { install.remove(); deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice; deferredInstallPrompt = null; }); document.body.append(install); install.style.display = 'block';
});

if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}));
renderSplash();
