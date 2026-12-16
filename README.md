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

- `data/portfolio.ts`: textos de PROYECTOS, MENSAJES y CALENDARIO, y el dinero del menú. Reemplazar los `—` por lo que se quiera.
- HÁBITOS, BIBLIOTECA y NOTAS se cargan desde la propia página y se guardan solos en la carpeta `guardado/` (un archivo por apartado). Son datos personales: no se suben a git, así que para tener una copia de seguridad hay que usar **SISTEMA → GUARDAR DATOS** (un solo archivo, que también incluye el calendario y los ajustes) o copiar esa carpeta.
- La música se elige en **SISTEMA → AJUSTES → Música de fondo**. Las canciones propias se agregan desde ahí (botón o arrastrando los archivos) y quedan en `guardado/musica/`; las que ya venían están en `public/audio/`.
- `data/ajustes.ts`: valores con los que empiezan los ajustes.
- `data/registro.ts`: reglas de esos tres apartados (categorías, niveles de las estadísticas, rachas).
- `components/archivados/` y `data/archivado.ts`: los apartados que se sacaron del menú (Sobre mí, Currículum, GitHub y Redes), por si se quieren volver a usar.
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

Y para la pantalla de estadísticas sociales de HÁBITOS (tecla **X**):

```
node scripts/estadisticas-p3r.mjs "C:/ruta/a/Output/Exports"
```

Y para las palabras gigantes de SISTEMA y AJUSTES:

```
node scripts/ajustes-p3r.mjs "C:/ruta/a/Output/Exports"
```

Para BIBLIOTECA (el Compendio de la Velvet Room y Elizabeth en 3D; en FModel, exportar antes
los modelos y animaciones de `Characters/Sub/SC0202` en ActorX):

```powershell
node scripts/velvet-p3r.mjs "C:/ruta/a/Output/Exports"
node scripts/elizabeth-p3r.mjs "C:/ruta/a/Output/Exports"
```

Con esos pasos hechos, el menú y los apartados quedan como en el juego:

| Apartado | Pantalla del juego | Archivo |
| --- | --- | --- |
| Menú principal | Menú (protagonista en 3D) | `components/Menu.tsx`, `MainMenu.tsx`, `MenuBackdrop.tsx` (dinero: `WALLET` en `data/portfolio.ts`) |
| Hábitos | Estado (estadísticas sociales) | `components/Habits.tsx`, `SocialStats.tsx` |
| Biblioteca | Compendio de la Velvet Room (Elizabeth está guardada en `Velvet.tsx`, sin mostrar) | `components/Library.tsx` y `components/Velvet.tsx` |
| Notas | Sistema | `components/Notes.tsx`, `Markdown.tsx` |
| Calendario | Calendario | `components/Calendar.tsx` |
| Proyectos | Misión | `components/Projects.tsx` |
| Sistema | Sistema | `components/System.tsx` (copia de datos: `respaldo.ts`) |
| Ajustes | Ajustes y Lista de reproducción | `components/Settings.tsx`, `Playlist.tsx` (reproductor: `musica.ts`) |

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
| Esc       | Volver                                  |
| G         | Mensajes: cambiar entre tus mensajes y Gmail |
| C         | Mensajes: escribir un correo nuevo en Gmail  |
| R         | Mensajes: responder el mensaje abierto       |
| Q / E     | Calendario: mes anterior / siguiente         |
| T         | Calendario: volver a hoy                     |
| Enter     | Calendario: agendar algo en el día elegido   |
| Tab       | Calendario: pasar a los planes del día       |
| Supr      | Calendario: borrar un plan (pulsar dos veces) |
| N         | Hábitos, Biblioteca, Notas: crear            |
| Supr      | Hábitos, Biblioteca, Notas: borrar (pulsar dos veces) |
| Enter / Espacio | Hábitos: marcar o desmarcar como cumplido hoy (los días pasados, con clic) |
| X         | Hábitos: ver las estadísticas sociales       |
| E         | Hábitos y Notas: editar                      |
| ← / →     | Biblioteca: restar o sumar progreso          |
| S         | Biblioteca: cambiar el estado                |
| Q / E, X  | Biblioteca: filtrar por estado / por categoría |
| Enter     | Biblioteca: editar la ficha                  |
| /         | Notas: buscar                                |
| T         | Notas: filtrar por etiqueta                  |
| F         | Notas: fijar o soltar                        |
| B, ← / →  | Notas: ocultar o mostrar la lista            |
| ← / →     | Ajustes: cambiar el valor                    |
| Enter     | Música: escuchar o pausar                    |
| Espacio   | Música: sacar o volver a poner en la lista   |
| F / R     | Música: arrancar siempre con esa / cambiarle el nombre |
| A, Supr   | Música: agregar canciones / borrar una agregada |
| ← / →     | Música: retroceder o adelantar 10 segundos   |
