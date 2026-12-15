# Especificación funcional

**Objetivo (consigna):** aplicación para vender departamentos, con ubicación geográfica y
con los datos de cada departamento dentro de su edificio.

**Roles:** *visitante* (consulta sin cuenta), *agente* (publica y administra sus
departamentos) y *administrador* (puede editar los de todos).

### F-01 Edificios con ubicación geográfica
- **Dado** un visitante sin sesión,
- **cuando** consulta los edificios,
- **entonces** recibe el nombre, la dirección, la latitud y la longitud de cada uno.

### F-02 Departamentos dentro de su edificio
- **Cuando** un visitante consulta un edificio,
- **entonces** recibe solo los departamentos de ese edificio, con piso, número, área,
  habitaciones, baños, precio, estado y descripción.
- Un edificio que no existe responde 404.

### F-03 Búsqueda de departamentos
- **Cuando** un visitante filtra por edificio o por un texto de la descripción,
- **entonces** recibe solo los departamentos que coinciden.

### F-04 Cuenta de agente
- **Cuando** alguien se registra mediante la API con nombre, correo y contraseña,
- **entonces** puede iniciar sesión con esos datos.
- Una contraseña incorrecta responde 401.
- No hay formulario de registro en la web.

### F-05 Publicación de departamentos
- **Dado** un agente con sesión,
- **cuando** publica un departamento en un edificio,
- **entonces** aparece dentro de ese edificio con estado `disponible`.
- Sin sesión, la API responde 401 y no publica nada.

### F-06 Mapa
- **Cuando** un visitante abre la página principal,
- **entonces** ve un mapa con un marcador por edificio.

### F-07 Ficha del departamento en la web
- **Cuando** un visitante elige un edificio de la lista,
- **entonces** ve sus departamentos con precio, piso, número, área, habitaciones, baños y estado.

### F-08 Panel de agente
- **Cuando** un agente ingresa en el panel y completa el formulario,
- **entonces** el departamento queda publicado en el edificio elegido.

### F-09 Estado de venta
- **Dado** el agente dueño de un departamento,
- **cuando** cambia su estado a `disponible`, `reservado` o `vendido`,
- **entonces** el cambio se guarda y los demás datos no se alteran.
- Ni un visitante (401) ni otro agente (403) pueden cambiarlo.
- Cualquier otro estado, o ninguno, responde 400 y no modifica nada.

### F-10 Cambio de estado desde el panel
- **Cuando** un agente ingresa en el panel,
- **entonces** ve solo sus departamentos y puede cambiar el estado de cada uno.
- El visitante ve el nuevo estado en la página principal.
- Si la API rechaza el cambio, el panel muestra el error y conserva el estado anterior.
