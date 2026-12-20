# Publicación en Vercel

La aplicación está preparada para desplegarse como una aplicación Next.js estándar. El proyecto no requiere un `vercel.json` adicional.

## Variables de entorno

Configura estas variables en el proyecto de Vercel, para los entornos que correspondan:

- `TURSO_DATABASE_URL`
- `TURSO_AUTH_TOKEN`
- `BETTER_AUTH_SECRET` (un secreto nuevo de al menos 32 caracteres)
- `BETTER_AUTH_URL` (la URL final de Vercel)
- `R2_ACCOUNT_ID`
- `R2_BUCKET`
- `R2_ACCESS_KEY_ID`
- `R2_SECRET_ACCESS_KEY`
- `R2_ENDPOINT`
- `GEMINI_API_KEY` (clave privada de Google AI Studio)
- `GEMINI_MODEL` (opcional; por defecto `gemini-3.5-flash`)

Antes de publicar:

1. Ejecutar `npm run typecheck`, `npm test`, `npm run lint` y `npm run build`.
2. Confirmar que Turso y R2 corresponden al entorno de destino.
3. Agregar las variables en Vercel sin copiar `.env.local` al repositorio.
4. Publicar y comprobar inicio de sesión, creación de movimiento y carga de comprobante.

El flujo de adjuntos usa URLs firmadas: el navegador carga el archivo directamente a R2 y el servidor conserva solamente sus metadatos y la referencia privada. El OCR se ejecuta desde el backend mediante `POST /api/attachments/:id/ocr`; la clave de Gemini nunca se expone al navegador.
