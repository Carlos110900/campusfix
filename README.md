# CampusFix

API REST para la gestión y el seguimiento de incidencias de mantenimiento universitario.

## Descripción

CampusFix centraliza los reportes de problemas en las instalaciones de una universidad, como fallas eléctricas, problemas de plomería, limpieza y mobiliario. Permite registrar incidencias, consultar su estado, asignar responsables y mantener un seguimiento mediante comentarios.

El producto es un backend independiente. No requiere una interfaz gráfica: las operaciones se realizan mediante solicitudes HTTP y respuestas JSON.

## Funcionalidades

| Feature | Descripción |
|---|---|
| 1. Registro de incidencias | Crear reportes con título, descripción, ubicación, categoría y prioridad. |
| 2. Consulta de incidencias | Consultar los reportes y filtrarlos por estado. |
| 3. Actualización de estados | Controlar el avance de una incidencia mediante transiciones autorizadas. |
| 4. Autenticación | Registrar usuarios, verificar credenciales e iniciar sesión con JWT. |
| 5. Asignación de responsables | Permitir que un administrador asigne incidencias a personal de mantenimiento. |
| 6. Comentarios | Registrar y consultar comentarios asociados a una incidencia y su autor. |

## Tecnologías

- Node.js y Express: servidor y API REST.
- TypeScript: lenguaje del backend.
- MongoDB y Mongoose: persistencia y modelos de datos.
- Docker: ejecución local de MongoDB 7.
- bcryptjs: hash y verificación de contraseñas.
- JSON Web Token (JWT): autenticación.
- Jest y ts-jest: pruebas automatizadas.
- PowerShell y MongoDB Compass: pruebas manuales y consulta de datos.

## Arquitectura

CampusFix utiliza una arquitectura por capas para separar las responsabilidades del backend.

```text
Cliente / PowerShell
        |
        v
Rutas de Express
        |
        v
Middleware (autenticación y permisos, cuando aplica)
        |
        v
Controladores (validación y respuesta HTTP)
        |
        v
Servicios (reglas de negocio)
        |
        v
Modelos Mongoose
        |
        v
MongoDB
```

La respuesta JSON se devuelve al cliente a través del controlador. Las rutas públicas de autenticación y salud no requieren JWT.

### Estructura del repositorio

```text
campusfix/
├── docs/
│   └── ADMIN_INICIAL.md
├── src/
│   ├── config/          # Conexión a MongoDB
│   ├── controllers/     # Validación y respuestas HTTP
│   ├── middleware/      # Autenticación y autorización
│   ├── models/          # Esquemas Mongoose
│   ├── routes/          # Endpoints
│   ├── services/        # Lógica de negocio
│   ├── tests/
│   │   └── incident-status.test.ts
│   ├── app.ts           # Configuración de Express
│   └── server.ts        # Inicio del servidor
├── .env.example
├── .gitignore
├── jest.config.cjs
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

## Instalación y ejecución

### Requisitos

- Node.js y npm (entorno de validación: Node.js 24).
- Docker Desktop en ejecución.
- Git.
- PowerShell para los ejemplos de este documento.
- Visual Studio Code y MongoDB Compass (opcionales).

### 1. Clonar el repositorio

```powershell
git clone https://github.com/Carlos110900/campusfix.git
cd campusfix
```

### 2. Instalar las dependencias

```powershell
npm.cmd ci
```

También se puede utilizar `npm.cmd install`. El comando `ci` instala las versiones registradas en `package-lock.json`.

### 3. Configurar las variables de entorno

```powershell
Copy-Item .env.example .env
```

Editar el archivo `.env`:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27019/campusfix
JWT_SECRET=REEMPLAZAR_CON_UNA_CLAVE_PRIVADA
```

Sustituir `JWT_SECRET` por una clave aleatoria y privada. No subir `.env` al repositorio. Si se utiliza otra base de datos o puerto, ajustar los comandos de los ejemplos según corresponda.

### 4. Iniciar MongoDB

Si el contenedor todavía no existe:

```powershell
docker run -d --name campusfix-mongo -p 127.0.0.1:27019:27017 -v campusfix-mongo-data:/data/db mongo:7
```

Si ya existe:

```powershell
docker start campusfix-mongo
```

Verificar que esté activo:

```powershell
docker ps
```

### 5. Compilar y ejecutar la aplicación

Modo desarrollo (reinicio automático):

```powershell
npm.cmd run dev
```

O ejecutar la versión compilada:

```powershell
npm.cmd run build
npm.cmd start
```

Mantener abierta la terminal del servidor. No es necesario ejecutar ambas modalidades al mismo tiempo.

### 6. Comprobar el servidor

Desde una segunda terminal:

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/health" -Method GET
```

Respuesta esperada:

```json
{
  "status": "OK",
  "service": "CampusFix",
  "message": "El servidor funciona correctamente"
}
```

## API REST

URL base local: `http://localhost:3000`.

Las solicitudes con cuerpo utilizan `Content-Type: application/json`. Las rutas protegidas requieren el encabezado `Authorization: Bearer <TOKEN_JWT>`.

| Método | Endpoint | Acceso | Éxito HTTP |
|---|---|---|---|
| GET | `/` | Público | 200 |
| GET | `/api/health` | Público | 200 |
| POST | `/api/auth/register` | Público | 201 |
| POST | `/api/auth/login` | Público | 200 |
| POST | `/api/incidents` | Autenticado | 201 |
| GET | `/api/incidents` | Autenticado | 200 |
| PATCH | `/api/incidents/:id/status` | Administrador o técnico asignado | 200 |
| PATCH | `/api/incidents/:id/assign` | Administrador | 200 |
| POST | `/api/incidents/:id/comments` | Autenticado | 201 |
| GET | `/api/incidents/:id/comments` | Autenticado | 200 |

### Registro e inicio de sesión

`POST /api/auth/register`

```json
{
  "name": "Usuario Ejemplo",
  "email": "usuario@ejemplo.com",
  "password": "SUSTITUIR_POR_PASSWORD_DE_PRUEBA"
}
```

El nombre debe tener al menos 2 caracteres, el correo debe tener un formato válido y la contraseña debe tener entre 8 y 72 caracteres según la validación de la aplicación. Las cuentas nuevas reciben el rol `reportante`. Un correo duplicado devuelve HTTP 409.

`POST /api/auth/login`

```json
{
  "email": "usuario@ejemplo.com",
  "password": "SUSTITUIR_POR_PASSWORD_DE_PRUEBA"
}
```

Devuelve los datos públicos del usuario y un JWT válido durante dos horas. Las credenciales incorrectas producen HTTP 401.

### Registro de incidencias

`POST /api/incidents`

```json
{
  "title": "Lámpara dañada",
  "description": "La lámpara del salón 101 no enciende.",
  "location": "Edificio A, salón 101",
  "category": "electricidad",
  "priority": "media"
}
```

Validaciones:

- `title`: entre 3 y 100 caracteres.
- `description`: mínimo 10 caracteres.
- `location`: obligatorio y no vacío.
- `category`: `electricidad`, `plomeria`, `limpieza`, `mobiliario` u `otro`.
- `priority`: `baja`, `media` o `alta`.

El estado inicial es `pendiente` y `assignedTo` comienza en `null`.

### Consulta de incidencias

`GET /api/incidents`

Se puede filtrar por estado con el parámetro opcional `status`:

```text
/api/incidents?status=pendiente
/api/incidents?status=en_proceso
/api/incidents?status=resuelta
```

Devuelve `count` y `data`, con las incidencias ordenadas de la más reciente a la más antigua.

### Actualización de estado

`PATCH /api/incidents/:id/status`

```json
{
  "status": "en_proceso"
}
```

El identificador `:id` corresponde al `_id` de la incidencia. Solo se permiten las transiciones definidas en las reglas de negocio. Los cambios prohibidos y los conflictos de estado devuelven HTTP 409.

### Asignación de responsables

`PATCH /api/incidents/:id/assign`

```json
{
  "userId": "ID_DEL_TECNICO"
}
```

Sustituir el valor por el identificador de una cuenta existente con rol `mantenimiento`. La operación requiere un administrador y guarda la referencia en `assignedTo`.

### Comentarios de seguimiento

`POST /api/incidents/:id/comments`

```json
{
  "text": "Se revisó el equipo y se corrigió la falla."
}
```

El texto debe tener entre 3 y 500 caracteres después de quitar los espacios de los extremos. El autor se obtiene del usuario autenticado.

`GET /api/incidents/:id/comments`

Devuelve `count` y `data`, con los comentarios ordenados del más antiguo al más reciente. Se incluyen el nombre y el rol del autor.

## Roles y permisos

| Operación | Reportante | Mantenimiento | Administrador |
|---|---|---|---|
| Registrar incidencias | Sí | Sí | Sí |
| Consultar incidencias | Sí | Sí | Sí |
| Cambiar estado | No | Solo asignadas | Sí |
| Asignar responsables | No | No | Sí |
| Agregar comentarios | Sí | Sí | Sí |
| Consultar comentarios | Sí | Sí | Sí |

Las incidencias y los comentarios son visibles para todos los usuarios autenticados; no se limita la consulta a los reportes propios.

### Configuración inicial del administrador

El registro público crea únicamente usuarios con rol `reportante`. Para configurar el primer administrador, seguir [docs/ADMIN_INICIAL.md](docs/ADMIN_INICIAL.md). El procedimiento requiere acceso autorizado a MongoDB y solo debe realizarse en un entorno controlado.

### Configuración del personal de mantenimiento

1. Registrar una cuenta por medio de `/api/auth/register`.
2. Abrir la base de datos correspondiente a la variable `MONGO_URI` (por defecto, `campusfix`):

```powershell
docker exec -it campusfix-mongo mongosh campusfix
```

3. Una persona autorizada puede asignar el rol al usuario registrado:

```javascript
db.users.updateOne(
  { email: "CORREO_DEL_TECNICO", role: "reportante" },
  { $set: { role: "mantenimiento" } }
)
```

Sustituir el correo de ejemplo por el correo real registrado. Verificar el resultado sin mostrar contraseñas:

```javascript
db.users.find(
  { role: "mantenimiento" },
  { name: 1, email: 1, role: 1 }
).toArray()
```

Escribir `exit` para salir de MongoDB. Este procedimiento es de administración local; no existe una ruta pública para elevar privilegios.

## Reglas de negocio

### Ciclo de vida de una incidencia

```text
pendiente --> en_proceso --> resuelta
```

- No se permite saltar directamente de `pendiente` a `resuelta`, regresar a un estado anterior ni cambiar una incidencia resuelta.
- El administrador puede modificar cualquier incidencia; el técnico solo puede modificar una incidencia asignada a su usuario.
- La actualización del estado compara el estado anterior con el documento almacenado para detectar conflictos cuando otra solicitud lo modifica primero.
- Solo un administrador puede asignar responsables, y el responsable debe pertenecer al rol `mantenimiento`.
- Los comentarios conservan su relación con la incidencia y el autor autenticado.

## Base de datos

Base de datos predeterminada: `campusfix`.

| Colección | Campos principales |
|---|---|
| `users` | `name`, `email`, `password` (hash), `role`, fechas |
| `incidents` | `title`, `description`, `location`, `category`, `priority`, `status`, `assignedTo`, fechas |
| `comments` | `incidentId`, `userId`, `text`, fechas |

`assignedTo` referencia a un usuario. `incidentId` y `userId` relacionan cada comentario con una incidencia y su autor.

## Manejo de errores

| HTTP | Significado |
|---|---|
| 200 | Consulta, inicio de sesión o modificación exitosa. |
| 201 | Recurso creado. |
| 400 | Datos, estados, filtros o identificadores inválidos. |
| 401 | Credenciales incorrectas o autenticación ausente, inválida o vencida. |
| 403 | Usuario autenticado sin autorización para la operación. |
| 404 | Incidencia o usuario requerido inexistente. |
| 409 | Correo duplicado, transición prohibida o conflicto de estado. |
| 500 | Error interno del servidor. |

Los controladores y middlewares devuelven mensajes JSON para los errores que gestionan.

## Ejemplo de uso con PowerShell

Con el servidor y MongoDB activos, ejecutar las solicitudes en una segunda terminal. Los siguientes comandos utilizan una cuenta registrada; para las operaciones administrativas usar una cuenta configurada como administrador.

### 1. Registrar una cuenta local de prueba

```powershell
$base = "http://localhost:3000"
$credencial = Get-Credential -Message "Correo y contraseña de la cuenta de prueba"

$body = @{
    name = "Usuario Ejemplo"
    email = $credencial.UserName
    password = $credencial.GetNetworkCredential().Password
} | ConvertTo-Json

Invoke-RestMethod -Uri "$base/api/auth/register" `
    -Method POST -ContentType "application/json" -Body $body
```

Si la cuenta ya existe, omitir el registro. En ese caso, definir `$base` como en el ejemplo y obtener las credenciales de la cuenta existente con `Get-Credential`.

### 2. Iniciar sesión

```powershell
$body = @{
    email = $credencial.UserName
    password = $credencial.GetNetworkCredential().Password
} | ConvertTo-Json

$login = Invoke-RestMethod -Uri "$base/api/auth/login" `
    -Method POST -ContentType "application/json" -Body $body

$token = $login.token
$headers = @{ Authorization = "Bearer $token" }
$login.user
```

No imprimir ni compartir el token.

### 3. Crear una incidencia

```powershell
$body = @{
    title = "Lámpara dañada"
    description = "La lámpara del salón 101 no enciende."
    location = "Edificio A"
    category = "electricidad"
    priority = "media"
} | ConvertTo-Json

$incidencia = Invoke-RestMethod -Uri "$base/api/incidents" `
    -Method POST -Headers $headers `
    -ContentType "application/json" -Body $body

$idIncidencia = $incidencia.data._id
$incidencia | ConvertTo-Json -Depth 5
```

### 4. Consultar incidencias

```powershell
Invoke-RestMethod -Uri "$base/api/incidents?status=pendiente" `
    -Method GET -Headers $headers | ConvertTo-Json -Depth 5
```

### 5. Asignar un responsable y actualizar el estado

Iniciar sesión como administrador siguiendo el paso 2 con sus credenciales y conservar `$idIncidencia` de la incidencia creada. Obtener el identificador del técnico desde la consulta de mantenimiento indicada anteriormente.

```powershell
$idTecnico = "ID_DEL_TECNICO"

$body = @{ userId = $idTecnico } | ConvertTo-Json
Invoke-RestMethod -Uri "$base/api/incidents/$idIncidencia/assign" `
    -Method PATCH -Headers $headers `
    -ContentType "application/json" -Body $body

$body = @{ status = "en_proceso" } | ConvertTo-Json
Invoke-RestMethod -Uri "$base/api/incidents/$idIncidencia/status" `
    -Method PATCH -Headers $headers `
    -ContentType "application/json" -Body $body
```

Para resolverla, iniciar sesión como el técnico asignado y ejecutar la misma solicitud de estado utilizando `resuelta` en el cuerpo. También puede resolverla el administrador.

### 6. Registrar y consultar comentarios

```powershell
$body = @{ text = "La incidencia fue atendida." } | ConvertTo-Json

Invoke-RestMethod -Uri "$base/api/incidents/$idIncidencia/comments" `
    -Method POST -Headers $headers `
    -ContentType "application/json" -Body $body

Invoke-RestMethod -Uri "$base/api/incidents/$idIncidencia/comments" `
    -Method GET -Headers $headers | ConvertTo-Json -Depth 5
```

## Pruebas automatizadas

Ejecutar desde la raíz del proyecto:

```powershell
npm.cmd test
```

El archivo `src/tests/incident-status.test.ts` contiene cinco pruebas Jest sobre la Feature 3 (actualización de estados). Se seleccionó por sus reglas de transición, autorización y actualización condicional.

Las pruebas simulan las consultas de Mongoose y, cuando corresponde, las solicitudes y respuestas de Express. No requieren iniciar MongoDB ni modifican datos reales. Los escenarios completos de la API se verifican por separado mediante solicitudes HTTP.

### Casos de prueba

| ID y tipo | Precondición | Entrada y pasos | Resultado esperado en API | Resultado obtenido en Jest |
|---|---|---|---|---|
| CP-01 — Happy Path: actualización permitida | Incidencia pendiente; administrador autorizado | Solicitar `en_proceso` | HTTP 200 y estado actualizado | PASS: el servicio devuelve `en_proceso` y utiliza el filtro de estado anterior. |
| CP-02 — Error Case: reportante sin permisos | Incidencia existente; reportante autenticado | Solicitar cambio de estado | HTTP 403; no continúa la actualización | PASS: middleware responde 403 y no llama a `next()`. |
| CP-03 — Error Case: salto prohibido | Incidencia pendiente; administrador autorizado | Solicitar `resuelta` | HTTP 409; conserva `pendiente` | PASS: controlador responde 409 y no llama a la actualización de Mongoose. |
| CP-04 — Edge Case: técnico sin asignación | Incidencia pendiente con `assignedTo: null`; técnico autenticado | Solicitar `en_proceso` | HTTP 403; no continúa la actualización | PASS: middleware responde 403 y no llama a `next()`. |
| CP-05 — Edge Case: estado final | Incidencia resuelta; administrador autorizado | Solicitar `en_proceso` | HTTP 409; conserva `resuelta` | PASS: controlador responde 409 y no llama a la actualización de Mongoose. |

Resultado verificado: 1 suite aprobada, 5 pruebas aprobadas y 0 fallidas. CP-01 verifica el servicio aislado, no una respuesta HTTP ni una escritura real en MongoDB.

## Validación funcional y reproducibilidad

Se comprobó el proyecto desde una clonación independiente, instalando sus dependencias, compilando TypeScript, ejecutando Jest e iniciando el servidor compilado. Para evitar afectar los datos originales, se utilizó `PORT=3001` y la base de datos `campusfix_validacion` en el entorno local.

| Operación | Resultado verificado |
|---|---|
| Compilación (`npm run build`) | Correcta |
| Suite Jest (`npm test`) | 5/5 PASS |
| Endpoint de salud | OK |
| Registro e inicio de sesión | Correctos; registro con rol inicial de reportante |
| Registro de incidencias | Estado inicial pendiente |
| Consulta y filtrado | Recuperación de la incidencia resuelta |
| Permisos | Reportante rechazado con HTTP 403 |
| Administrador inicial | Cuenta configurada desde una base independiente |
| Asignación | Responsable de mantenimiento guardado |
| Transiciones | Administrador inicia atención y técnico asignado resuelve |
| Comentarios | Técnico registra comentario y reportante lo consulta |
| Persistencia | Usuario e incidencia comprobados en MongoDB; comentarios recuperados mediante la API |

Durante la regresión también se verificó el rechazo de transiciones prohibidas con HTTP 409. Tras actualizar dependencias se repitieron la compilación y las pruebas automatizadas. La auditoría de producción en ese momento reportó cero vulnerabilidades conocidas (`npm audit --omit=dev`); este resultado puede cambiar con nuevas alertas de seguridad.

## Seguridad y alcance

- Contraseñas almacenadas mediante hash bcrypt.
- JWT con expiración de dos horas y permisos comprobados contra la base de datos.
- Archivo `.env` excluido de Git; `.env.example` contiene únicamente valores de ejemplo.
- Inicialización de roles reservada a personas autorizadas con acceso a MongoDB.
- La configuración documentada corresponde a un entorno local de desarrollo. Para producción se requiere habilitar autenticación en MongoDB, restringir accesos y CORS, gestionar secretos y aplicar medidas adicionales de seguridad.

El alcance funcional de CampusFix comprende las seis funcionalidades centrales descritas. La versión se ha validado localmente; no se documenta un despliegue público porque no se ha realizado.

## Mejoras futuras

- Interfaz web para los usuarios.
- Fotografías adjuntas y notificaciones de seguimiento.
- Historial de cambios de incidencias.
- Ampliación de pruebas automatizadas e integración con una base de datos de pruebas.
- Despliegue en un entorno de producción con configuración de seguridad adecuada.

## Repositorio

[CampusFix en GitHub](https://github.com/Carlos110900/campusfix)
