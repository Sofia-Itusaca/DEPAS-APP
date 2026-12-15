# Especificaciones y arnés de pruebas

Cada especificación tiene un identificador (`F-01`, `S-01`...) y describe un comportamiento
que se puede comprobar. El arnés de [`tests/`](../tests) contiene al menos una prueba
automática por cada identificador, y falla si alguna especificación se queda sin prueba.

| Archivo | Contenido |
|---|---|
| [`01-funcional.md`](./01-funcional.md) | Qué debe hacer la aplicación |
| [`02-seguridad.md`](./02-seguridad.md) | Qué ataques debe resistir: uno por cada vulnerabilidad del pentest |

Estas especificaciones se redactaron **después** de la primera versión del código, a partir
de la consigna, y se usan para verificarla.

Cómo ejecutar el arnés: ver el [README principal](../README.md).
