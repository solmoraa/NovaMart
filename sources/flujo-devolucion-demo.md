# Flujo de devolución de demostración

La devolución se completa en el formulario del storefront. Es un flujo de demostración: no llama a un servicio externo, no emite un reintegro y no implica que la solicitud haya sido aprobada.

## Captura de datos por voz

1. Al iniciar una devolución, abrir `mostrar_info_ayuda` con `title: "Devolución"` y `summary: "{}"`.
2. Completar, preguntando de a un dato y esperando cada respuesta: `order_id`, `contact`, `product` y `reason`.
3. Después de cada respuesta, actualizar el formulario con `mostrar_info_ayuda`; `summary` debe ser un JSON serializado que incluya los datos ya confirmados. El borrador conserva los campos previos.
4. Cuando estén completos, resumir los cuatro datos y pedir confirmación explícita.
5. Solo después de un sí claro, llamar una vez a `enviar_devolucion`.
6. Con `ok: true`, informar el `request_id`. No decir que hubo reintegro ni que la devolución fue aprobada.

## Respuesta `missing_fields`

Si `enviar_devolucion` responde `ok: false` con `missing_fields`, usar las etiquetas devueltas. La lista puede contener todos los campos que faltan; preguntar solo por el primero, completar ese campo en el formulario y esperar la respuesta antes de continuar. No volver a pedir datos ya capturados. Si la lista está vacía o no está presente, tratarlo como un error: no inventar el campo faltante ni afirmar que se envió.

## Envío manual y privacidad de sesión

El cliente también puede tocar **Enviar devolución** en el formulario. El frontend avisa al agente cuando eso ocurre; Sol reconoce el envío y no vuelve a llamar a `enviar_devolucion`. Una nueva conversación inicia con el formulario vacío. No solicitar contraseñas, datos de tarjeta ni documentos de identidad. Mantener las reglas de elegibilidad de la política antes de preparar la solicitud.
