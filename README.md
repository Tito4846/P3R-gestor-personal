# Portafolio Persona

Portafolio personal con estilo de menú de videojuego (ambientado en Persona 3).
Pensado para uso local: un lugar donde guardar mis cosas.

Hecho con [Next.js](https://nextjs.org), React y Framer Motion.

## Cómo levantarlo

La primera vez (o después de borrar `node_modules`), instalar las dependencias:

```bash
npm install
```

Modo desarrollo (los cambios se ven al instante):

```bash
npm run dev
```

Después abrir [http://localhost:3000](http://localhost:3000) y hacer clic en la pantalla de inicio.
Para pararlo: `Ctrl + C` en la terminal.

Versión optimizada (hay que volver a compilar después de cada cambio):

```bash
npm run build
npm run start
```

## Dónde editar el contenido

- `data/portfolio.ts`: todo lo que se muestra en cada apartado (textos, currículum, redes, enlaces). Reemplazar los `—` por lo que se quiera.
- `data/original-content.ts`: copia del contenido original de la plantilla, solo como referencia (la web no lo usa).
- `public/`: imágenes, vídeos, música, efectos de sonido y fuentes.

## Archivos del juego

Los números del calendario, la luz del agua y los retratos de MENSAJES salen de tu
exportación de FModel y viven en `public/p3r` (no se suben a git). Para regenerarlos:

```
node scripts/importar-p3r.mjs "C:/ruta/a/Output/Exports"
```

Para ver todas las piezas de los menús (Sistema, Ajustes, Calendario, Vínculo social,
Habilidad y Misión) con sus colores, tiempos y fuentes:

```
node scripts/pantallas-p3r.mjs "C:/ruta/a/Output/Exports"
```

y después abrir http://localhost:3000/p3r/catalogo.html

Para armar al protagonista 3D de los menús (en FModel, exportar la carpeta
`Characters/Player/PC0051`, modelos en glTF y animaciones en ActorX, y la carta
`Props/Pp2001`, todo en ActorX):

```
node scripts/personaje-p3r.mjs "C:/ruta/a/Output/Exports"
```

y abrir http://localhost:3000/p3r/personaje.html

Y para la explosión de agua y los números del dinero del menú principal:

```
node scripts/menu-p3r.mjs "C:/ruta/a/Output/Exports"
```

Con esos pasos hechos, el menú y los apartados quedan como en el juego:

| Apartado | Pantalla del juego | Archivo |
| --- | --- | --- |
| Menú principal | Menú (protagonista en 3D) | `components/Menu.tsx`, `MainMenu.tsx`, `MenuBackdrop.tsx` (dinero: `WALLET` en `data/portfolio.ts`) |
| Sobre mí | Habilidad | `components/About.tsx` |
| Currículum | Ajustes | `components/Resume.tsx` |
| GitHub | Equipar | `components/Github.tsx` |
| Redes | Vínculo social | `components/Socials.tsx` |
| Calendario | Calendario | `components/Calendar.tsx` |
| Proyectos | Misión | `components/Projects.tsx` |

Lo común está en `components/camp.tsx` (agua, cursores, textos) y
`components/heroEngine.ts` (el personaje 3D).

Los tiempos del juego están en cuadros. La velocidad general se cambia con `FPS` en
`components/p3r.tsx` (más alto = más rápido).

## Conectar Gmail (sección MENSAJES)

La sección MENSAJES puede mostrar tu bandeja de entrada real de Gmail (tecla **G**).
El permiso es de **solo lectura**: el portafolio no puede enviar, borrar ni modificar correos.
El acceso queda en memoria y vence a la hora (o al recargar la página).

Se configura una sola vez, en la consola de Google Cloud (gratis):

1. Entrar a <https://console.cloud.google.com> con tu cuenta de Google y crear un proyecto nuevo (por ejemplo "Portafolio Persona").
2. **APIs y servicios → Biblioteca**: buscar **Gmail API** y pulsar **Habilitar**.
3. **Google Auth Platform** (o "Pantalla de consentimiento de OAuth"):
   - Tipo de usuario: **Externo**. Nombre de la app y tu correo como contacto.
   - En **Público / Usuarios de prueba**: agregar tu propia dirección de Gmail.
   - En **Acceso a datos**: agregar el permiso `https://www.googleapis.com/auth/gmail.readonly`.
4. **Clientes → Crear cliente**:
   - Tipo: **Aplicación web**.
   - **Orígenes de JavaScript autorizados**: `http://localhost:3000`
   - Crear y copiar el **ID de cliente** (termina en `.apps.googleusercontent.com`).
5. Pegarlo en el archivo `.env.local` del proyecto:

   ```
   NEXT_PUBLIC_GOOGLE_CLIENT_ID=123456-abc.apps.googleusercontent.com
   ```

6. Reiniciar el servidor (`Ctrl + C` y otra vez `npm run dev`).

La primera vez que pulses **G**, Google va a avisar que la app "no está verificada": es normal porque la creaste vos y está en modo de prueba. Elegí *Continuar*.

Si usás `npm run build`, hay que volver a compilar después de cambiar `.env.local`.

## Controles

| Tecla     | Acción                                  |
|-----------|-----------------------------------------|
| ↑ / ↓     | Moverse por el menú o la lista          |
| Enter     | Entrar / mostrar / abrir                |
| → / ←     | Ver el detalle o los enlaces / volver   |
| Esc       | Volver al menú                          |
| G         | Mensajes: cambiar entre tus mensajes y Gmail |
| C         | Mensajes: escribir un correo nuevo en Gmail  |
| R         | Mensajes: responder el mensaje abierto       |
| Q / E     | Calendario: mes anterior / siguiente         |
| T         | Calendario: volver a hoy                     |
| Enter     | Calendario: agendar algo en el día elegido   |
| Tab       | Calendario: pasar a los planes del día       |
| Supr      | Calendario: borrar un plan (pulsar dos veces) |
