# Caja Express POS

[English](#english) · [Español](#español)

---

## English

A **local-first Point of Sale (POS)** system built for neighborhood shops, bakeries, cafés, and fast-checkout counters operating in **Colombian Pesos (COP)** that need rapid billing without unit-by-unit inventory overhead.

Built with **React 19, TypeScript, Tailwind CSS v4, Express, and native Node.js `node:sqlite`**, featuring a clean **Apple Human Interface Guidelines** inspired UI (Light & Dark modes), fault-tolerant USB/Bluetooth barcode & QR scanning, and automatic **`$50` / `$100`** cash rounding for fast change calculation.

### The Real-World Problem It Solves

Small retail counters rarely need heavy ERP inventory; they need to solve three tasks in seconds:
1. **Instant checkout (*Quick Charge*)** for any custom amount or one-tap/scan access to frequent catalog items.
2. **Cash rounding in Colombian Pesos** (for example, rounding `$8,930` to `$8,950` or `$9,000`) so cashiers and customers can settle cash payments without coin friction.
3. **Clear Cashier vs. Owner separation:** cashiers land straight in the register, while the owner unlocks profit analytics, catalog CRUD, ticket voiding, Excel (`.xlsx`) exports, and `.db` backups with a **numeric PIN**—running **100% offline**.

### Architecture

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       Frontend React 19 + TypeScript                    │
│   TopBar + Collapsible Sidebar (Light/Dark, Font Scale, Audio Cues)     │
│                                                                         │
│   Cashier Mode                       Owner Mode (PIN + HttpOnly Cookie) │
│    ├─ PosView                         ├─ DashboardView (4 KPIs + 7d SVG)│
│    │   ├─ QuickChargeBar              ├─ CatalogView (CRUD + Rounding)  │
│    │   ├─ ProductGrid (HID Scanner)   ├─ ReportsView (Paged + Voiding)  │
│    │   └─ CartPanel + CheckoutPanel   └─ SettingsView (Store, PIN, .db) │
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ REST / JSON (127.0.0.1)
┌──────────────────────────────────▼──────────────────────────────────────┐
│                       Modular Express Backend                           │
│  server/app.mjs ──▶ auth/{ownerSession,pinHash}.mjs                     │
│                 ├─ routes/{categories,products,sales,reports,settings}  │
│                 ├─ services/{productQueries,reportService}.mjs          │
│                 ├─ barcodeUtils.mjs (NETUM US/ES fix + QR/EAN split)    │
│                 ├─ excelExport.mjs (Multi-sheet COP + CWE-1236 guard)   │
│                 └─ db.mjs (node:sqlite WAL + daily VACUUM INTO backups) │
└─────────────────────────────────────────────────────────────────────────┘
```

### Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide Icons, Web Audio API feedback tones.
- **Backend:** Node.js (`>=22.5` for `node:sqlite`), Express 4, ExcelJS.
- **Database:** Embedded SQLite (`WAL` mode, foreign keys, indexed queries, and automated daily `VACUUM INTO` backups with 14-day retention).

### Security & AppSec Highlights

- **PIN Hashing:** Owner PINs are stored as `scrypt` hashes with random 16-byte salts and verified using `crypto.timingSafeEqual` (never plaintext).
- **Backend Session Enforcement:** Unlocking Owner Mode issues a 256-bit random token in an `HttpOnly; SameSite=Strict` cookie enforced by `requireOwner` across all administrative, reporting, export, and backup endpoints.
- **Brute-Force Protection:** Shared rate limiting (5 failed attempts → 30-second `429` lockout) across both PIN verification and PIN change endpoints.
- **Catalog Price Integrity:** Server-side checkout enforces authoritative catalog prices from SQLite unless overridden by an authenticated Owner session.
- **Export & Header Hardening:** Strict `YYYY-MM-DD` date validation, CWE-1236 Excel formula neutralization (`sanitizeExcelText`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `127.0.0.1` local binding.

### Quick Start

On first launch, the server creates a clean local SQLite database (`0` products, `0` sales, and a default `General` category), ready for immediate *Quick Charge* sales or adding your own catalog items. Optional environment variables are documented in [`.env.example`](./.env.example) (`PORT=3457`, `POS_DB_PATH=./data/caja-express.db`).

```bash
# 1. Install dependencies
npm install

# 2. Build the production frontend
npm run build

# 3. Start the server (http://localhost:3457)
npm start
```

- **Default Demo Owner PIN:** **`1234`** (click **Dueño** in the top bar or sidebar; can be changed in *Mi Negocio y PIN*).
- **Automated AppSec & E2E API Tests:**
  ```bash
  npm run test:api
  ```

### License

Distributed under the **MIT License**. See [LICENSE](./LICENSE).

---

## Español

[Volver a English](#english)

Sistema de punto de venta (**POS local-first**) diseñado para tiendas de barrio, panaderías, cafeterías y mostradores de atención rápida en **pesos colombianos (COP)** que necesitan cobrar ágilmente sin la complejidad de un inventario por unidades.

Desarrollado con **React 19, TypeScript, Tailwind CSS v4, Express y `node:sqlite`** nativo de Node.js, con una interfaz sobria inspirada en las **Apple Human Interface Guidelines** (modo Claro y Oscuro), lector de códigos de barras/QR y redondeo automático a **`$50` o `$100`** para agilizar el pago en efectivo y el cálculo exacto de vueltas.

### El problema real que resuelve

En muchos comercios pequeños los cajeros no llevan inventario estricto por unidad; necesitan resolver en segundos tres cosas:
1. **Cobrar cualquier monto al instante (*Cobro Rápido*)** o escanear/tocar productos frecuentes de una lista de precios.
2. **Redondear totales incómodos en pesos colombianos** (por ejemplo, pasar de `$8.930` a `$8.950` o `$9.000`) para evitar fricción con monedas al dar vueltas.
3. **Separar la operación diaria del control administrativo:** el cajero entra directo a vender, mientras el dueño desbloquea con **PIN numérico** el resumen de ganancias, edición de catálogo, anulación de tickets, cierres en Excel (`.xlsx`) y copias de seguridad (`.db`), funcionando **100% sin internet**.

### Arquitectura

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       Frontend React 19 + TypeScript                    │
│   TopBar + Sidebar colapsable (Claro / Oscuro, Tamaño texto, Sonidos)   │
│                                                                         │
│   Modo Caja                          Modo Dueño (PIN + Cookie HttpOnly) │
│    ├─ PosView                         ├─ DashboardView (4 KPIs + SVG 7d)│
│    │   ├─ QuickChargeBar              ├─ CatalogView (CRUD + Redondeo)  │
│    │   ├─ ProductGrid (Escáner HID)   ├─ ReportsView (Paginado + Anular)│
│    │   └─ CartPanel + CheckoutPanel   └─ SettingsView (Negocio, PIN,.db)│
└──────────────────────────────────┬──────────────────────────────────────┘
                                   │ REST / JSON (127.0.0.1)
┌──────────────────────────────────▼──────────────────────────────────────┐
│                       Backend Modular en Express                        │
│  server/app.mjs ──▶ auth/{ownerSession,pinHash}.mjs                     │
│                 ├─ routes/{categories,products,sales,reports,settings}  │
│                 ├─ services/{productQueries,reportService}.mjs          │
│                 ├─ barcodeUtils.mjs (NETUM US/ES + separar QR+EAN)      │
│                 ├─ excelExport.mjs (ExcelJS COP + filtro CWE-1236)      │
│                 └─ db.mjs (node:sqlite WAL + respaldo VACUUM INTO)      │
└─────────────────────────────────────────────────────────────────────────┘
```

### Stack técnico

- **Frontend:** React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide Icons, tonos de confirmación con Web Audio API.
- **Backend:** Node.js (`>=22.5` por `node:sqlite`), Express 4, ExcelJS.
- **Base de datos:** SQLite embebido (modo `WAL`, llaves foráneas, consultas indexadas y respaldo automático diario mediante `VACUUM INTO` con retención de 14 días).

### Seguridad aplicada (AppSec)

- **PIN hasheado con `scrypt`:** el PIN de dueño nunca se guarda en texto plano; usa salt aleatorio de 16 bytes y comparación en tiempo constante (`crypto.timingSafeEqual`).
- **Autorización en el servidor:** al validar el PIN se emite una cookie de sesión `HttpOnly; SameSite=Strict` validada por `requireOwner` en todas las rutas de administración, reportes, exportación y respaldos.
- **Protección anti-fuerza bruta:** bloqueo compartido de 30 segundos (`HTTP 429`) tras 5 intentos fallidos tanto en inicio de sesión como en cambio de PIN.
- **Integridad de precios:** el cajero no puede alterar precios de catálogo desde el cliente en `POST /api/sales`; solo el Dueño autenticado puede sobrescribirlos.
- **Hardening adicional:** validación estricta de fechas (`YYYY-MM-DD`), mitigación de *Excel Formula Injection* (CWE-1236), cabeceras `nosniff` / `DENY` / `no-referrer` y enlace local exclusivo en `127.0.0.1`.

### Inicio rápido (Base de datos limpia desde cero)

Al iniciar por primera vez, el sistema crea automáticamente una base de datos SQLite local vacía (`0` productos, `0` ventas y una categoría base `General`), lista para usar **Cobro Rápido** al instante o registrar tus propios productos. Las variables opcionales están documentadas en [`.env.example`](./.env.example) (`PORT=3457`, `POS_DB_PATH=./data/caja-express.db`).

```bash
# 1. Instalar dependencias
npm install

# 2. Compilar el cliente de producción
npm run build

# 3. Iniciar el servidor (http://localhost:3457)
npm start
```

- **PIN inicial (Modo Dueño):** haz clic en **Dueño** en la barra superior o lateral e ingresa **`1234`** (puedes cambiarlo desde *Mi Negocio y PIN*).
- **Pruebas automatizadas AppSec y E2E (API):**
  ```bash
  npm run test:api
  ```

### Licencia

Distribuido bajo licencia **MIT**. Consulta el archivo [LICENSE](./LICENSE).
