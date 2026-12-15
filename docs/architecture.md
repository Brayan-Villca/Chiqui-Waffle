# Chiqui Waffles — Arquitectura inicial

## Objetivo

Construir una PWA mobile-first para pedidos de waffles, empezando con un prototipo ejecutable y evolucionando hacia autenticación, catálogo, carrito y pedidos reales.

## Capas

```text
PWA estática
├── index.html
├── styles.css
├── app.js
├── manifest.json
└── sw.js
        │
        ▼
Supabase
├── Auth: correo/contraseña, Google y Facebook
├── profiles: nombre, correo, WhatsApp
├── products: waffles, toppings, precios, disponibilidad
├── orders: usuario, dirección, total, estado
└── order_items: productos y cantidades
```

## Primer slice actual

```text
Splash
→ Bienvenida
→ ¿Cómo quieres continuar?
├── Crear una cuenta
│   └── Registro real por correo + perfil con WhatsApp
├── Iniciar sesión
│   └── Correo, contraseña y recuperación
└── Continuar como invitado
    └── Catálogo, carrito local; comprar requiere sesión
```

Google y Meta quedan fuera de este slice hasta configurar sus aplicaciones OAuth. La autenticación real de correo se ejecuta con Supabase Auth; la PWA no maneja secretos.

## Entorno creado

- Proyecto Supabase: `chiqui-waffles`.
- Región: `sa-east-1`.
- Referencia: `nedzgtsdpfsrcrckrjtl`.
- Plan: Free.
- URL pública: `https://nedzgtsdpfsrcrckrjtl.supabase.co`.
- Site URL configurada: `https://chiqui-waffles-pwa.vercel.app`.
- Redirects de desarrollo: `localhost:4173` y `127.0.0.1:4173`.

Las credenciales públicas de frontend están en `.env.local`, que está ignorado por Git. El secreto de base de datos está fuera del repositorio, en la configuración local protegida del equipo.

## Datos mínimos del perfil

La tabla inicial `public.profiles` ya fue creada en Supabase con RLS y políticas para que cada usuario autenticado solo pueda leer, insertar y actualizar su propio registro.

- `id`: UUID de Supabase Auth.
- `full_name`: nombre completo.
- `email`: correo verificado.
- `whatsapp`: móvil boliviano.
- `created_at`.

El teléfono es requerido para entregas y soporte. Si el usuario entra con Google o Facebook sin teléfono, debe pasar por una pantalla de completar perfil antes de pedir.

## Pago de prueba

El checkout usa el QR estático BCP ubicado en `public/assets/qr-bcp.jpeg`. El usuario ve el total, escanea el QR y sube una imagen o PDF del comprobante. Supabase guarda el pedido en `orders`, sus productos en `order_items` y el comprobante privado en el bucket `payment-receipts`, con estado `pending_review` para revisión manual. Después de enviar el comprobante, el usuario comparte la ubicación GPS o escribe la dirección y una referencia; esos datos quedan asociados al pedido.

## Seguridad

La validación actual es solo UX/UI. Antes de producción:

- Repetir todas las validaciones en el servidor.
- Usar Supabase Auth para contraseñas; nunca guardar contraseñas propias en la tabla `profiles`.
- Usar políticas RLS para que cada usuario solo vea sus perfiles y pedidos.
- Usar consultas parametrizadas o el cliente oficial, nunca concatenar SQL con datos del usuario.
- Mantener secretos OAuth y claves de servicio fuera del frontend.
- Verificar correo y, si se necesita OTP, elegir un proveedor real para WhatsApp.

## Despliegue

- Desarrollo: `http://localhost:4173`.
- Preview: Vercel con URL `*.vercel.app`.
- Producción: dominio propio + HTTPS + proyecto Supabase con backups y límites revisados.

## Flujo de ramas

```text
main       → producción
feature/* → cambios de una funcionalidad
```

Cada cambio debe probarse localmente antes de fusionarlo a `main`.

## Próximos pasos

1. Crear el repositorio remoto.
2. Subir este primer slice.
3. Conectar el repositorio a Vercel.
4. Crear el proyecto Supabase.
5. Implementar registro e inicio de sesión por correo.
6. Añadir OAuth Google y Facebook.
7. Crear catálogo y carrito.
