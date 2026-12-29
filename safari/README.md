# Formed - Chatwoot en Reservo para Safari (Mac)

Es la misma extensión de Chrome: los archivos de la carpeta principal sirven para los dos navegadores.
Safari solo pide otra forma de instalarla.

## Requisitos
- macOS con **Safari 26.2 o superior** (Safari → Acerca de Safari). Las versiones anteriores
  no guardan la sesión de Chatwoot dentro de Reservo (cookies particionadas).
- La bandeja con el cambio `frame-ancestors` desplegado (PR de Chatwoot «permitir que Reservo
  embeba la bandeja»). Safari no deja que la extensión quite `X-Frame-Options`.
- Tailscale conectado, igual que en Chrome (bandeja.formedchile.cl resuelve a la red interna).

## Opción A: probar en 2 minutos, sin Xcode (temporal)
1. Copiar la carpeta `formed-chatwoot-reservo` al Mac (por ejemplo, en Documentos).
2. Safari → Ajustes → **Avanzado** → marcar **Mostrar funciones para desarrolladores web**.
3. Safari → Ajustes → **Desarrollador** → **Agregar extensión temporal…** → elegir la carpeta
   `formed-chatwoot-reservo`.
4. Safari → Ajustes → **Extensiones** → «Formed - Chatwoot en Reservo» → **Editar sitios web** →
   `reservo.cl` y `bandeja.formedchile.cl` en **Permitir**.
5. Abrir `https://reservo.cl/` e iniciar sesión en Chatwoot la primera vez.

Safari la borra al cerrarse o a las 24 horas. Sirve para probar, no para el día a día.

## Opción B: instalación fija (app «Formed Chatwoot»)
Necesita **Xcode** (gratis en la App Store; abrirlo una vez y aceptar la licencia).

1. Copiar la carpeta `formed-chatwoot-reservo` al Mac.
2. Terminal:
   ```bash
   cd ~/Documents/formed-chatwoot-reservo
   bash safari/crear-app-safari.sh
   ```
   Crea `/Applications/Formed Chatwoot.app` y la abre.
3. Safari → Ajustes → Avanzado → **Mostrar funciones para desarrolladores web**.
4. Safari → Ajustes → **Desarrollador** → marcar **Permitir extensiones sin firmar** (pide la clave
   del Mac). En algunas versiones está en el menú **Desarrollo** de la barra superior.
5. Safari → Ajustes → **Extensiones** → activar «Formed - Chatwoot en Reservo» y dar permiso a
   `reservo.cl` y `bandeja.formedchile.cl` (Editar sitios web → Permitir).

Sin cuenta de Apple Developer, el paso 4 se pierde cada vez que se cierra Safari y hay que repetirlo.
Para que quede activada para siempre, firmarla con la cuenta de Apple Developer de Formed:
```bash
EQUIPO=XXXXXXXXXX bash safari/crear-app-safari.sh   # Team ID en developer.apple.com → Membership
```
Con la cuenta iniciada en Xcode (Ajustes → Cuentas) no hace falta el paso 4.

## Actualizar
Reemplazar la carpeta y repetir la opción usada (B vuelve a crear la app).
