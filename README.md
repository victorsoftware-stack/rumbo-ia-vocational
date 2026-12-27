# RumboIA · Sistema de Orientación Vocacional Inteligente

Plataforma web **100% Open Source y de costo cero** para detectar la mejor carrera para estudiar mediante el modelo **RIASEC de John Holland**, con motor de recomendación determinista y explicable en servidor, gráfico de radar interactivo, catálogo bilingüe de 24 carreras, comparador lado a lado y reporte descargable en PDF.

## Características principales

- **Evaluación RIASEC de 36 preguntas (6 secciones)** con escala Likert 1–5 y guardado automático en navegador.
- **Motor matemático determinista en servidor** (`src/lib/scoring.ts`) basado en **similitud coseno** entre el perfil del usuario y cada carrera (0–100%), seguro contra divisiones por cero y con explicaciones claras (*"¿Por qué esta carrera encaja contigo?"*).
- **Gráfico de Radar interactivo** (`recharts`) con superposición opcional de cualquiera de las carreras recomendadas.
- **Catálogo de 24 carreras bilingües (ES/EN)** en niveles universitario, tecnológico y técnico, con filtros por búsqueda y nivel.
- **Comparador lado a lado** de hasta 3 carreras (duración, demanda, materias clave, habilidades y dimensiones dominantes).
- **Reporte PDF descargable** generado en el servidor con `pdf-lib` (sin requerir Chromium).
- **Modo diurno / nocturno** sincronizado con gráficos y **multi-idioma ES/EN** en toda la interfaz.
- **Esquema PostgreSQL Serverless para Neon** (`src/db/schema.ts`) con **Drizzle ORM** y script de seed (`src/db/seed.ts`).
- **Seguridad OWASP**: cabeceras HTTP endurecidas (`CSP`, `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`), validación estricta con `zod`, rate limiting en APIs y sanitización anti-CSV injection.

## Stack Tecnológico (Free Tier)

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript estricto
- **Estilos:** Tailwind CSS v4
- **Gráficos:** Recharts
- **PDF:** `pdf-lib`
- **Base de datos:** Neon PostgreSQL Serverless + Drizzle ORM
- **Validación:** Zod
- **Pruebas:** Vitest
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)
- **Despliegue:** Vercel

## Configuración local

```bash
npm install
cp .env.example .env.local
npm run dev
```

### Base de datos Neon (opcional para persistencia)

1. Crea una base de datos en [Neon](https://neon.tech).
2. Configura `DATABASE_URL` (pooled) y `DIRECT_URL` (direct) en `.env.local` y en Vercel.
3. Ejecuta las migraciones y el seed:

```bash
npm run db:generate
npm run db:migrate
npm run db:seed
```

## Pruebas y verificación

```bash
npm run type-check
npm test
npm run build
```

## Aviso

Esta plataforma es una herramienta de orientación vocacional educativa. No constituye un diagnóstico psicológico clínico.
