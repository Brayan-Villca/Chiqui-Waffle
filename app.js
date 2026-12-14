const app = document.querySelector('#app');
let deferredInstallPrompt = null;

const suspiciousInputPattern = /(?:--|;|\/\*|\*\/|\b(?:select|insert|update|delete|drop|union|alter|create|truncate)\b)/i;
const ascendingOrDescendingDigits = /(?:0123|1234|2345|3456|4567|5678|6789|9876|8765|7654|6543|5432|4321|3210)/;
const boliviaPhonePattern = /^(?:\+?591)?[67]\d{7}$/;

const icon = (letter, className = '') => `<span class="provider-icon ${className}" aria-hidden="true">${letter}</span>`;
const frame = (content, className = '') => `<section class="phone screen ${className}">${content}</section>`;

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

function renderSplash() {
  app.innerHTML = frame(`
    <span class="decor one" aria-hidden="true"></span>
    <span class="decor two" aria-hidden="true"></span>
    <span class="decor three" aria-hidden="true"></span>
    <span class="decor four" aria-hidden="true"></span>
    <div class="brand-lockup">
      <img class="brand-image splash-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" />
    </div>
    <div class="loading-copy">
      <p>Preparando algo delicioso...</p>
      <div class="progress" role="progressbar" aria-label="Cargando Chiqui Waffles"><span></span></div>
      <small>Hecho con cariño, servido con alegría</small>
    </div>
  `, 'splash');
  window.setTimeout(renderWelcome, 1200);
}

function renderWelcome() {
  app.innerHTML = frame(`
    <div class="top-brand">
      <img class="brand-image welcome-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" />
    </div>
    <div class="hero">
      <div class="waffle-logo" aria-hidden="true"></div>
      <h1>Un momento dulce<br />para ti</h1>
      <p>Waffles calientitos, toppings deliciosos y mucho cariño en cada pedido.</p>
    </div>
    <div>
      <button class="primary-button" type="button" data-action="start">Comenzar</button>
      <p class="tagline">Pide fácil · Disfruta más</p>
    </div>
  `, 'welcome');
}

function renderAuthChoice() {
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back">‹&nbsp; Volver</button>
    <div class="auth-heading">
      <img class="brand-image compact-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" />
      <h1>¿Cómo quieres<br />continuar?</h1>
      <p>Elige una opción para empezar tu pedido.</p>
    </div>
    <div class="choice-stack">
      <button class="choice primary" type="button" data-action="create-account">
        <span class="provider-icon" aria-hidden="true">+</span>
        <span><span class="choice-title">Crear una cuenta</span><span class="choice-subtitle">Regístrate con tu correo electrónico</span></span>
        <span class="choice-arrow" aria-hidden="true">›</span>
      </button>
      <div class="divider" aria-hidden="true">o</div>
      <button class="choice" type="button" data-action="google-login">
        ${icon('G', 'google')}
        <span><span class="choice-title">Iniciar sesión con Google</span><span class="choice-subtitle">Accede de forma rápida y segura</span></span>
        <span class="choice-arrow" aria-hidden="true">›</span>
      </button>
    </div>
    <p class="auth-status" id="auth-status" role="status" aria-live="polite"></p>
    <p class="trust-note">Tus datos están protegidos. Al continuar aceptas nuestros términos y política de privacidad.</p>
  `, 'auth');
}

function renderCreateAccount() {
  app.innerHTML = frame(`
    <button class="back-button" type="button" data-action="back-auth">‹&nbsp; Volver</button>
    <div class="auth-heading form-heading">
      <img class="brand-image compact-logo" src="./assets/logo-chiqui-waffles.png" alt="Chiqui Waffle" />
      <h1>Crear una cuenta</h1>
      <p>Completa tus datos para pedir y coordinar la entrega por WhatsApp.</p>
    </div>
    <form class="signup-form" id="signup-form" novalidate aria-labelledby="signup-title">
      <h2 id="signup-title" class="sr-only">Datos de la cuenta</h2>
      <div class="field-group">
        <label for="full-name">Nombre completo <span aria-hidden="true">*</span></label>
        <input id="full-name" name="fullName" type="text" autocomplete="name" placeholder="Ej. Ana Pérez" required minlength="2" enterkeyhint="next" aria-describedby="full-name-help" />
        <small id="full-name-help">Usaremos tu nombre para identificar tu pedido.</small>
      </div>
      <div class="field-group">
        <label for="email">Correo electrónico <span aria-hidden="true">*</span></label>
        <input id="email" name="email" type="email" autocomplete="email" placeholder="tu@correo.com" required enterkeyhint="next" aria-describedby="email-help" />
        <small id="email-help">Lo usaremos para verificar tu cuenta y recuperar tu contraseña.</small>
      </div>
      <div class="field-group">
        <label for="whatsapp">Teléfono de WhatsApp <span aria-hidden="true">*</span></label>
        <input id="whatsapp" name="whatsapp" type="tel" inputmode="tel" autocomplete="tel" placeholder="+591 700 00000" required pattern="^[+0-9 ()-]{8,20}$" enterkeyhint="next" aria-describedby="whatsapp-help" />
        <small id="whatsapp-help">Lo necesitamos para coordinar la entrega y darte soporte.</small>
      </div>
      <div class="field-group">
        <label for="password">Contraseña <span aria-hidden="true">*</span></label>
        <input id="password" name="password" type="password" autocomplete="new-password" placeholder="Mínimo 8 caracteres" required minlength="8" enterkeyhint="next" aria-describedby="password-help" />
        <small id="password-help">Usa al menos 8 caracteres.</small>
      </div>
      <div class="field-group">
        <label for="password-confirmation">Confirmar contraseña <span aria-hidden="true">*</span></label>
        <input id="password-confirmation" name="passwordConfirmation" type="password" autocomplete="new-password" placeholder="Repite tu contraseña" required minlength="8" enterkeyhint="done" aria-describedby="password-confirmation-help" />
        <small id="password-confirmation-help">Las contraseñas deben coincidir.</small>
      </div>
      <p class="form-status" id="signup-status" role="status" aria-live="polite"></p>
      <button class="primary-button form-submit" type="submit">Crear cuenta</button>
      <p class="form-legal">Al continuar aceptas nuestros términos y política de privacidad.</p>
    </form>
  `, 'auth form-screen');

  const fullName = document.querySelector('#full-name');
  const email = document.querySelector('#email');
  const whatsapp = document.querySelector('#whatsapp');
  const password = document.querySelector('#password');
  const confirmation = document.querySelector('#password-confirmation');
  const setSuspiciousValidity = (input) => {
    input.setCustomValidity(hasSuspiciousInput(input.value) ? 'Revisa este campo: contiene caracteres o palabras no permitidas en esta demostración.' : '');
  };
  const syncPhoneValidity = () => {
    const normalized = normalizePhone(whatsapp.value);
    whatsapp.setCustomValidity(boliviaPhonePattern.test(normalized) ? '' : 'Ingresa un número móvil boliviano válido: 6xxxxxxx, 7xxxxxxx o +591 6/7xxxxxxx.');
  };
  const syncPasswordValidity = () => {
    const rules = validatePassword(password.value);
    const valid = Object.values(rules).every(Boolean);
    password.setCustomValidity(valid || !password.value ? '' : 'Usa 8 caracteres, una mayúscula, un número, un carácter especial y evita 4 números consecutivos.');
    confirmation.setCustomValidity(confirmation.value && confirmation.value !== password.value ? 'Las contraseñas no coinciden.' : '');
  };
  [fullName, email].forEach((input) => {
    input.addEventListener('blur', () => setSuspiciousValidity(input));
    input.addEventListener('input', () => input.setCustomValidity(''));
  });
  whatsapp.addEventListener('blur', syncPhoneValidity);
  whatsapp.addEventListener('input', () => whatsapp.setCustomValidity(''));
  password.addEventListener('blur', syncPasswordValidity);
  password.addEventListener('input', syncPasswordValidity);
  confirmation.addEventListener('input', syncPasswordValidity);
}

app.addEventListener('click', (event) => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (!action) return;
  if (action === 'start') renderAuthChoice();
  if (action === 'back') renderWelcome();
  if (action === 'back-auth') renderAuthChoice();
  if (action === 'create-account') renderCreateAccount();
  if (action === 'google-login') {
    const status = document.querySelector('#auth-status');
    if (status) status.textContent = 'Demo: aquí se abriría la autenticación segura de Google.';
  }
});

app.addEventListener('submit', (event) => {
  const form = event.target.closest('#signup-form');
  if (!form) return;
  event.preventDefault();
  const fullName = form.querySelector('#full-name');
  const email = form.querySelector('#email');
  const whatsapp = form.querySelector('#whatsapp');
  const password = form.querySelector('#password');
  const confirmation = form.querySelector('#password-confirmation');
  const status = form.querySelector('#signup-status');
  const phone = normalizePhone(whatsapp.value);
  const passwordRules = validatePassword(password.value);
  const passwordValid = Object.values(passwordRules).every(Boolean);
  fullName.setCustomValidity(hasSuspiciousInput(fullName.value) ? 'Revisa el nombre: contiene una expresión no permitida en esta demostración.' : '');
  email.setCustomValidity(hasSuspiciousInput(email.value) ? 'Revisa el correo: contiene una expresión no permitida en esta demostración.' : '');
  whatsapp.setCustomValidity(boliviaPhonePattern.test(phone) ? '' : 'Ingresa un número móvil boliviano válido: 6xxxxxxx, 7xxxxxxx o +591 6/7xxxxxxx.');
  password.setCustomValidity(passwordValid ? '' : 'La contraseña necesita 8 caracteres, una mayúscula, un número, un carácter especial y no puede contener 4 números consecutivos.');
  confirmation.setCustomValidity(confirmation.value === password.value ? '' : 'Las contraseñas no coinciden.');
  if (!form.reportValidity()) {
    status.textContent = 'Revisa los campos marcados antes de continuar.';
    return;
  }
  status.textContent = 'Demo: tus datos cumplen las reglas. Falta conectar el backend.';
});

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  const install = document.createElement('button');
  install.className = 'install-button';
  install.type = 'button';
  install.textContent = 'Instalar app';
  install.addEventListener('click', async () => {
    install.remove();
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
  });
  document.body.append(install);
  install.style.display = 'block';
});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch(() => {}));
}

renderSplash();
