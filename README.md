# Chiqui Waffles PWA

Primer prototipo mobile-first de Chiqui Waffles. Incluye:

1. Splash con logo y mensaje de carga.
2. Bienvenida con carrusel de historia, misión, visión y valores; el botón `Comenzar` aparece al terminar el carrusel.
3. Acceso por crear cuenta, iniciar sesión o continuar como invitado.
4. Registro real con Supabase Auth por correo y contraseña.
5. Verificación de correo y recuperación de contraseña.
6. Perfil vinculado a `public.profiles` con nombre, correo y WhatsApp.
7. Catálogo inicial de prueba: las tarjetas agregan productos al carrito y el invitado necesita sesión para continuar con la compra.
8. Pago de prueba con QR estático BCP y carga de comprobante para revisión manual.
9. Ubicación de entrega por GPS con mapa interactivo y marcador arrastrable, o dirección y referencia escrita.

## Ejecutar localmente

Instala dependencias y arranca Vite:

```bash
npm install
npm run dev
```

Abre `http://localhost:5173` o el puerto que indique Vite. Para compilar producción:

```bash
npm run build
npm run preview
```

La configuración local se lee desde `.env.local` y no debe subirse a Git. Las variables esperadas son `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`.

## Autenticación actual

- Correo y contraseña: conexión real con Supabase.
- Confirmación de correo: activa según la configuración del proyecto.
- Recuperación de contraseña: enlace enviado por Supabase.
- Continuar como invitado: permite explorar el catálogo de demostración.
- Comprar: bloqueado hasta iniciar sesión.
- Google y Meta: pendientes; no se presentan como autenticación real.

La validación del navegador mejora la UX, pero el backend sigue siendo la autoridad. Las contraseñas las gestiona Supabase Auth y no se guardan en `public.profiles`.

## Estructura importante

- `assets/productos-webp/`: logo, mascota, QR y fotografías de productos en WebP para reducir peso de descarga.
- `assets/logo-chiqui-waffles.png`: logo fuente original conservado para referencia.
- `assets/mascot-waffle.png`: mascota fuente original conservada para referencia.
- `tipografia/Monoround.otf`: tipografía secundaria para textos y controles.
- `tipografia/candelis-demo/Candelis DEMO.ttf`: tipografía principal para títulos y marca.
- `icons/`: iconos de instalación de la PWA.
- `app.js`: flujo de pantallas, autenticación y modo invitado.
- `supabase/`: migraciones y documentación de backend.

## Paleta

- Amarillo: `#FDC53C`
- Naranja: `#F6A213`
- Marrón: `#2D1804`
- Crema: `#FFEACC`

## Próximo slice

Añadir catálogo real desde Supabase, carrito, perfil editable y pedidos. Después configurar OAuth de Meta sin aceptar compras de invitados.
