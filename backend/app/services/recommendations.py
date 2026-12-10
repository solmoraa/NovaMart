"""Complementos del catálogo NovaMart, basados en usos y características publicadas."""

# Cada alternativa tiene su propio motivo; no se infiere compatibilidad técnica.
RELATED_PRODUCTS = {
    "nova-x1": [
        ("nova-watch-s", "Los audífonos acompañan con música tus caminatas, y el reloj con GPS te ayuda a registrar la actividad."),
        ("nova-glow", "La cancelación de ruido de los audífonos y la luz regulable de la lámpara ayudan a crear un espacio para concentrarte."),
    ],
    "nova-buds": [
        ("nova-watch-s", "Los Buds resistentes al sudor acompañan tus entrenamientos con música, y el reloj permite seguir tu actividad con GPS."),
        ("nova-powerbank-20k", "Para tus salidas, combiná los audífonos con una batería externa que ofrece energía de reserva para tus dispositivos compatibles."),
    ],
    "nova-mini": [
        ("nova-powerbank-20k", "El parlante lleva tu música a las salidas y la batería externa suma energía de reserva para tus dispositivos compatibles."),
        ("nova-glow", "La música del parlante y la luz regulable de la lámpara permiten ambientar un rincón de tu casa."),
    ],
    "nova-soundbar-300": [
        ("nova-glow", "La barra mejora el sonido de tus películas y la lámpara permite regular la luz para una noche de cine en casa."),
        ("nova-brew-12", "Podés acompañar tus películas con café: la barra aporta sonido y la cafetera prepara hasta doce tazas para compartir."),
    ],
    "nova-watch-s": [
        ("nova-buds", "El reloj registra tu actividad con GPS y los audífonos resistentes al sudor te acompañan con música al entrenar."),
        ("nova-x1", "El reloj acompaña el seguimiento de tu actividad y los audífonos ofrecen música con cancelación de ruido para tus momentos de descanso."),
    ],
    "nova-powerbank-20k": [
        ("nova-mini", "Un equipo para tus salidas: música portátil con el parlante y energía de reserva con la batería externa para dispositivos compatibles."),
        ("nova-buds", "Los audífonos te acompañan durante los viajes y la batería externa suma energía de reserva para tus dispositivos compatibles."),
    ],
    "nova-brew-12": [
        ("nova-glow", "La cafetera prepara tu café y la lámpara aporta luz regulable para acompañar la lectura o el trabajo."),
        ("nova-pour-over", "La cafetera sirve para preparar hasta doce tazas; el set de vertido suma otra forma de preparar café manualmente en una jarra de 600 ml."),
    ],
    "nova-pour-over": [
        ("nova-brew-12", "El set permite preparar café manualmente; la cafetera complementa esa rutina cuando preferís programar la preparación o servir hasta doce tazas."),
        ("nova-glow", "El café preparado con el set y una luz regulable ayudan a armar un rincón de lectura en casa."),
    ],
    "nova-clean-r5": [
        ("nova-brew-12", "Dos tareas cotidianas más simples: el robot aspira y trapea mientras la cafetera programable prepara el café."),
        ("nova-glow", "El robot ayuda a mantener limpio tu espacio y la lámpara permite ajustar la iluminación para disfrutarlo."),
    ],
    "nova-glow": [
        ("nova-x1", "La luz regulable y la cancelación de ruido de los audífonos se complementan para crear un espacio de concentración."),
        ("nova-brew-12", "La lámpara ilumina tu rincón de lectura o trabajo y la cafetera prepara el café para acompañarlo."),
    ],
}
