# TuneIn

Las emisoras de TuneIn en Gladys: explore y busque en el catálogo público, elija una emisora y obtenga la dirección de su flujo para sus escenas. El servicio es en línea (nube), sin cuenta.

## Instalación

1. En Gladys, abra **Integraciones** y luego la tienda de integraciones externas.
2. Busque **TuneIn** y haga clic en **Instalar**.
3. Espere a que arranque el contenedor: la integración aparece en la lista.

## Configuración

No se necesita cuenta. En la pestaña **Configuración** puede listar sus **emisoras favoritas** por su identificador de TuneIn (la parte `sNNNN` de la dirección de la página de la emisora, p. ej. `s24896`), separados por comas. El botón **Probar la conexión con TuneIn** comprueba que TuneIn responde.

## Uso

Añada el reproductor **TuneIn** a Gladys desde los dispositivos descubiertos. En su panel de música, explore el catálogo (primero sus favoritas), busque una emisora y selecciónela: el reproductor muestra su nombre, lema y logotipo. Escribir el estado de reproducción inicia la última emisora (o su primera favorita) o borra la selección. TuneIn solo proporciona el flujo: para oírlo, envíe la dirección del flujo a un altavoz en una escena. El reproductor se comprueba cada minuto.

## Escenas y paneles

- **Disparador «Emisora no disponible»**: la emisora seleccionada ya no responde. Variables: `station_id`, `station_name`.
- **Acción «Elegir una emisora»**: toma un identificador de emisora (`s24896`) o un nombre para buscar; devuelve `playing`, `station_id`, `station_name` y `stream_url`.
- **Acción «Deseleccionar la emisora»**: devuelve `stopped`.
- **Widget «Radio TuneIn»**: la emisora seleccionada y botones para sus cuatro primeras favoritas, más un botón de parada.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-tunein/issues).
