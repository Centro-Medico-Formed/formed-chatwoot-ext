# Formed - Chatwoot en Reservo

Extensión de Chrome y Safari (Manifest V3) para el panel de Reservo (`https://reservo.cl/`).

- Cambia el botón **Agentes IA** del menú superior por **Chatwoot** (icono de chat, mismo estilo del menú).
- Al presionarlo abre `https://bandeja.formedchile.cl/` embebido debajo del menú, sin salir de Reservo. El iframe queda cargado al volver a Reservo.
- `https://reservo.cl/chatwoot?num={{telefono_1}}` abre ese chat dentro de Reservo, igual que `bandeja.formedchile.cl/app/numero/…` (si no hay chat, ofrece iniciar la conversación).
- Quita `X-Frame-Options` solo de las respuestas de `bandeja.formedchile.cl` cargadas como iframe desde `reservo.cl` (`reglas/embebido.json`). No cambia nada en el servidor.

## Instalar para probar
1. Chrome → `chrome://extensions` → activar **Modo de desarrollador**.
2. **Cargar descomprimida** → elegir esta carpeta.
3. Recargar `https://reservo.cl/` e iniciar sesión en Chatwoot la primera vez dentro del iframe.

## Safari (Mac)
Mismos archivos. Instalación en `safari/README.md`.

## Notas
- Sin permisos de lectura de datos: solo `declarativeNetRequest` y acceso a `reservo.cl` y `bandeja.formedchile.cl`.
- Si Reservo cambia su HTML, el botón se busca por `href` que contenga `/agendapro/agentes_ia` o por el texto «Agentes IA».
