# Ferretería Baret — Sitio Web Oficial & Panel de Control

Plataforma web oficial de **Ferretería Baret**, ubicada en **Los Frailes 2do, Santo Domingo Este, República Dominicana**. Rediseñada con el sistema visual **Workshop Cobalt** y reforzada con controles de seguridad.

---

## Estructura del Proyecto

```text
Ferreteria/
├── index.html          # Página de inicio (hero, ofertas, recomendados, marcas)
├── productos.html      # Catálogo con búsqueda, filtros y ordenamiento
├── producto.html       # Detalle de producto dinámico (?id=...)
├── servicios.html      # Servicios y formulario de presupuesto por WhatsApp
├── nosotros.html       # Misión, visión, valores e historia
├── admin.html          # Panel administrativo seguro (noindex)
├── favicon.svg         # Ícono del sitio
├── robots.txt          # Directivas SEO (excluye /admin, /sql y /referencia)
├── sitemap.xml         # Mapa del sitio SEO
├── vercel.json         # Cabeceras HTTP de seguridad (CSP, HSTS, X-Frame-Options)
├── .vercelignore       # Excluye referencia/, sql/ y README.md del despliegue
├── css/
│   └── styles.css      # Estilos del sistema Workshop Cobalt
├── js/
│   ├── security.js     # Anti-XSS, validación de URLs/archivos, PBKDF2, lockout
│   ├── supabase-client.js # Conexión a Supabase
│   ├── script.js       # Lógica de tienda, catálogo, detalle y carrito
│   └── admin.js        # Lógica del panel administrativo
├── img/                # Imágenes optimizadas de la tienda y productos
├── sql/
│   └── supabase-security.sql # Políticas RLS y validaciones en Supabase
└── referencia/         # Archivos de referencia del diseño (no se publican)
```

---

## Seguridad Implementada

- Autenticación principal con **Supabase Auth** + políticas **RLS** en base de datos (`sql/supabase-security.sql`).
- Respaldo local cifrado con **PBKDF2-SHA256** (100,000 iteraciones y sal aleatoria).
- Protección **anti fuerza bruta** (5 intentos fallidos = bloqueo por 5 minutos).
- Cierre automático de sesión por inactividad (**30 minutos**).
- Defensa **anti-XSS** (escape de HTML, validación de URLs, bloqueo de imágenes SVG, sin `onclick=` ni `onerror=` en línea).
- Cabeceras HTTP estrictas en `vercel.json` (CSP sin `'unsafe-inline'` en `script-src`, HSTS, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`).

---

## Ubicación y Horarios

- **Dirección**: C/ Simón Bolívar #18, 101 Frailes II, Barrio Nuevo, Marginal Las Américas, Km 10½, Santo Domingo Este.
- **Teléfono / WhatsApp**: [(809) 598-8068](https://wa.me/18095988068)
- **Horario**:
  - Lunes a Viernes: 8:00 AM - 6:00 PM
  - Sábados: 8:00 AM - 5:00 PM
  - Domingos: Cerrado
