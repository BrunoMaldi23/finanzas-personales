# Auditoría funcional y UX

## Verificado y corregido

- Autenticación por email y contraseña en producción.
- Rol administrativo server-side con Better Auth Admin.
- Usuario `brunopsg061@gmail.com` marcado como `admin` en Turso.
- CRUD base de usuarios desde Administración: crear y listar.
- Restablecimiento administrativo de contraseña sin mostrar contraseñas.
- Contraseña visible/oculta en el login.
- Estado responsive para escritorio y móvil conservado.
- R2 privado para comprobantes y OCR de Gemini desde el backend.
- Producción Vercel, Turso, R2 y Gemini configurados.
- Recuperación de contraseña por Gmail SMTP, con respuesta genérica y enlace seguro.
- Logout disponible en la barra lateral de escritorio y en el perfil responsive.

## Pendientes honestos

- Presupuestos: el botón existe, pero falta el formulario de creación/edición conectado a categorías.
- Metas: el botón existe, pero falta el formulario de creación/aportes conectado a movimientos.
- Configuración: preferencias de perfil, moneda, seguridad y notificaciones están en cola.
- Escanear boleta: está en cola; el OCR base ya existe, pero falta el flujo de confirmación de datos antes de crear el movimiento.

## Criterios aplicados

- Nunca se muestran contraseñas en el panel ni se almacenan en texto plano.
- Los controles de administración se validan en el servidor; ocultar un botón no es una medida de seguridad.
- Las acciones sin backend no se presentan como si persistieran datos.
