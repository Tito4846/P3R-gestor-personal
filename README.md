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

Después abrir [http://localhost:3000](http://localhost:3000): entra directo al menú. La primera vez pide nombre y apellido en el contrato (después se cambian en **SISTEMA → AJUSTES → Tu nombre**). La música arranca con la primera tecla o clic, porque el navegador no deja que suene antes.
Para pararlo: `Ctrl + C` en la terminal.

Versión optimizada (hay que volver a compilar después de cada cambio):

```bash
npm run build
npm run start
```

## Dónde editar el contenido

- `data/portfolio.ts`: textos de MENSAJES y CALENDARIO, y el dinero del menú (si no conectaste Mercado Pago). Reemplazar los `—` por lo que se quiera.
- HÁBITOS, PROYECTOS, BIBLIOTECA y NOTAS se cargan desde la propia página y se guardan solos en la carpeta `guardado/` (un archivo por apartado). Son datos personales: no se suben a git, así que para tener una copia de seguridad hay que usar **SISTEMA → GUARDAR DATOS** (un solo archivo, que también incluye el calendario y los ajustes) o copiar esa carpeta.
- La música se elige en **SISTEMA → AJUSTES → Música de fondo**. Las canciones propias se agregan desde ahí (botón o arrastrando los archivos) y quedan en `guardado/musica/`; las que ya venían están en `public/audio/`.
- `data/ajustes.ts`: valores con los que empiezan los ajustes.
- `data/registro.ts`: reglas de esos apartados (categorías, niveles de las estadísticas, rachas).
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

Para las piezas del calendario de HÁBITOS:

```
node scripts/rutina-p3r.mjs "C:/ruta/a/Output/Exports"
node scripts/firma-p3r.mjs "C:/ruta/a/Output/Exports"
node scripts/contrato-p3r.mjs "C:/ruta/a/Output/Exports"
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

## Conectar Gmail y Mercado Pago

Los pasos están en [CONEXIONES.md](CONEXIONES.md). Las dos conexiones son de solo lectura.
Para ver si andan: **SISTEMA → AJUSTES → Conexiones**.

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
| N         | Hábitos, Proyectos, Biblioteca, Notas: crear |
| Supr      | Hábitos, Proyectos, Biblioteca, Notas: borrar (pulsar dos veces) |
| Enter / Espacio | Hábitos: marcar o desmarcar (también con un clic en el hábito) |
| ← / →     | Hábitos: ver y corregir otro día               |
| D         | Hábitos: abrir el detalle (últimas 4 semanas, editar, borrar) |
| Z         | Hábitos y Proyectos: deshacer lo último que se borró (7 segundos) |
| X         | Hábitos: ver las estadísticas sociales       |
| E         | Hábitos y Notas: editar                      |
| V / P     | Estadísticas sociales: ver cómo se sube de rango o se gana un punto (no guarda nada) |
| Enter / → | Proyectos: pasar a las tareas (ahí Enter las tilda y Supr las borra); ← o Esc vuelve |
| A / M / O | Proyectos: agregar una tarea / modificar el proyecto / abrir su enlace |
| C / P     | Proyectos: completar (o empezar una idea) / pausar |
| Q / E, X  | Proyectos: en marcha, ideas o completados / ordenar |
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
