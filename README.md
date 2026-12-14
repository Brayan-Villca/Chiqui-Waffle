# Chiqui Waffles PWA

Primer prototipo mobile-first de Chiqui Waffles. Incluye las tres primeras vistas del flujo:

1. Splash con logo y mensaje de carga.
2. Bienvenida con botón `Comenzar`.
3. Decisión inicial entre crear una cuenta e iniciar sesión con Google.

## Ejecutar localmente

Desde esta carpeta:

```bash
python3 -m http.server 4173
```

Abre `http://localhost:4173` en el navegador.

Para probar la instalación PWA y el service worker, usa `localhost` o despliega con HTTPS. La autenticación de Google está simulada por ahora; todavía no hay backend ni OAuth real.

## Estructura importante

- `assets/logo-chiqui-waffles.png`: logo oficial usado en splash, bienvenida, decisión de acceso y formulario.
- `icons/`: iconos de instalación de la PWA.

## Paleta

- Amarillo: `#FDC53C`
- Naranja: `#F6A213`
- Marrón: `#2D1804`
- Crema: `#FFEACC`

## Próximo slice

Conectar el formulario con un backend y añadir autenticación real con Google/Facebook. La validación actual es solo de UX/UI: el backend deberá validar y proteger los datos antes de salir al mercado. Después continuaremos con el catálogo de waffles y el carrito.
