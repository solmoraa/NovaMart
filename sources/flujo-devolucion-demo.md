# Formulario de devolución de demostración

El frontend reutiliza la herramienta cliente existente `mostrar_info_ayuda`.
No requiere registrar una herramienta nueva. El contexto enviado al iniciar
la llamada describe este protocolo. Pendiente validar el flujo remoto en el
workspace Partner Hackathon LatAm - Argentina: el conector actual devuelve
404 para el agente de NovaMart.

Instrucciones para el nodo de devoluciones del agente:

- Cuando pidan preparar una devolución, abrir inmediatamente `mostrar_info_ayuda`
  con `title: "Devolución"` y `summary: "{}"`.
- Tomar la iniciativa y preguntar de a un dato: número de pedido (`order_id`),
  email o teléfono de contacto (`contact`), producto (`product`) y motivo (`reason`).
- Después de cada respuesta, llamar la misma herramienta; `summary` contiene
  un objeto JSON serializado con los campos confirmados. Ejemplo:
  `{"order_id":"NM-123","product":"Nova Glow"}`.
- La herramienta mezcla los campos con el borrador visible y devuelve `next_field`.
  Pedir ese dato, sin volver a preguntar los ya completados. Permitir correcciones.
- No inventar valores, solicitar contraseñas, tarjetas ni documentos de identidad.
- Cuando no falten campos, resumir y pedir revisar los datos. No afirmar que se
  registró una devolución, se verificó elegibilidad ni se inició un reintegro.

Los datos quedan en memoria de la página, sin persistencia ni envío a un servicio
de devoluciones. Los datos dictados sí forman parte de la conversación de voz.
Una devolución real requiere integrar el servicio de pedidos y devoluciones.
