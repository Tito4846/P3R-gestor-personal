# Conectar Gmail y Mercado Pago

Las claves van en el archivo **`.env.local`**, en la carpeta del proyecto. Ya tiene los dos
renglones: hay que pegar cada clave después del `=`, sin espacios ni comillas, y guardar.

```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=
MERCADOPAGO_ACCESS_TOKEN=
```

Después, reiniciar el servidor: `Ctrl + C` en la terminal y otra vez `npm run dev`.
Para ver si quedó bien: **SISTEMA → AJUSTES → Conexiones**.

`.env.local` no se sube a git ni entra en GUARDAR DATOS.

## Gmail

El permiso es de **solo lectura**: no puede enviar, borrar ni modificar correos. Es gratis.

1. Entrá a <https://console.cloud.google.com/projectcreate> con la cuenta de Gmail que querés ver y creá un proyecto (por ejemplo, "Portafolio").
2. Abrí <https://console.cloud.google.com/apis/library/gmail.googleapis.com> y pulsá **Habilitar**. Arriba tiene que figurar tu proyecto.
3. Abrí <https://console.cloud.google.com/auth/overview>, pulsá **Comenzar** y completá:
   - Nombre de la app y tu correo.
   - Público: **Externo**.
   - Tu correo como contacto.
4. En **Público → Usuarios de prueba**, agregá tu dirección de Gmail. Si falta este paso, Google responde "acceso bloqueado".
5. En **Acceso a los datos → Agregar o quitar permisos**, agregá `https://www.googleapis.com/auth/gmail.readonly` y guardá.
6. En **Clientes → Crear cliente**:
   - Tipo: **Aplicación web**.
   - **Orígenes autorizados de JavaScript**: `http://localhost:3000`
   - Las URI de redireccionamiento quedan vacías.
7. Copiá el **ID de cliente** (termina en `.apps.googleusercontent.com`) y pegalo en `NEXT_PUBLIC_GOOGLE_CLIENT_ID`. El "secreto" no hace falta.

Para usarlo: **MENSAJES** y la tecla **G**. La primera vez Google avisa que la app no está
verificada, porque la creaste vos: **Continuar**. El acceso dura una hora y se pierde al
recargar la página; con **G** se renueva.

## Mercado Pago

Muestra tu saldo en el recuadro de dinero del menú. El portafolio solo consulta: no cobra,
no paga ni transfiere.

> El **Access Token** de Producción es como una contraseña: con él se puede operar tu cuenta por
> la API, no solo mirarla. No lo compartas ni lo pegues en un chat. Esta carpeta está dentro de
> OneDrive, así que `.env.local` también se copia a tu nube. Si alguna vez se filtra, se
> renueva desde la misma pantalla de credenciales y el anterior deja de servir.

1. Entrá a <https://www.mercadopago.com.ar/developers/panel/app> con tu cuenta y creá una aplicación (cualquier nombre; si pregunta el producto, Checkout Pro sirve).
2. Abrila y entrá en **Credenciales → Producción**. Si pide activarlas, completá el rubro y un sitio web, y aceptá los términos.
3. Copiá el **Access Token** (empieza con `APP_USR-`). No es la Public Key ni el Client Secret. El de **Prueba** no muestra tu dinero.
4. Pegalo en `MERCADOPAGO_ACCESS_TOKEN`.

Cómo lee el saldo:

- Primero prueba la **consulta directa**. Mercado Pago no la documenta y puede no estar habilitada para tu cuenta. Si responde, el dinero se actualiza cada 5 minutos.
- Si no responde, pide el **reporte de Liberaciones**, que es la forma oficial. Tarda unos minutos y se renueva cada 3 horas, así que puede ir un poco atrasado. Los reportes pedidos quedan listados en tu cuenta, y si nunca los usaste se crea su configuración.
- El reporte muestra el dinero **disponible**: puede no coincidir con lo invertido o reservado que ves en la app.

El último saldo conocido queda en `guardado/dinero.json`, y es lo que se ve si no hay internet.
Sin clave, el recuadro usa el número de `WALLET` en `data/portfolio.ts`. Para ocultarlo:
**AJUSTES → Ajustes de visualización → Dinero en el menú**.

## Si algo falla

| Mensaje | Qué hacer |
| --- | --- |
| Acceso bloqueado (Google) | Agregarte como usuario de prueba (Gmail, paso 4) |
| `origin_mismatch` (Google) | El origen tiene que ser exactamente `http://localhost:3000` (paso 6) |
| El navegador bloqueó la ventana | Permitir ventanas emergentes para `localhost` |
| Mercado Pago rechazó la clave | Copiar de nuevo el Access Token de **Producción**, entero |
| El reporte no trae las columnas del saldo | En Mercado Pago → Reportes → Liberaciones, agregar las columnas que nombra el mensaje |
