# Casos de prueba · Quiz Studio 1.0.0

Pantallas: Biblioteca (Library), Editor, Práctica (Practice), Resultados (Results) y Ajustes (Settings). Al abrir, la herramienta ya tiene cargado el
ejemplo; «Cargar ejemplo» y «Reiniciar» están en Ajustes.

## Casos específicos (D05)

| ID     | Acción                                               | Resultado esperado                                                                       |
| ------ | ---------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| D05-01 | Responder las opciones 1, 0, 0 (B, A, A)             | 2/3 aciertos, 1 error, 66,7 %; la revisión coincide.                                     |
| D05-02 | Intentar avanzar sin responder / confirmar dos veces | No avanza sin respuesta; no se duplica la puntuación.                                    |
| D05-03 | Crear una pregunta con opciones repetidas            | Error; no se puede practicar el cuestionario hasta corregirlo.                           |
| D05-04 | Reintentar                                           | 0 respondidas; las mismas 3 preguntas; sin resultados previos activos.                   |
| D05-05 | Salir durante un intento                             | Pide confirmación; cancelar mantiene el intento; confirmar lo descarta y permite editar. |

## Casos comunes

| ID  | Acción                                                            | Resultado esperado                                                                  |
| --- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| C01 | Abrir `artifact.html` en un navegador sin conexión                | Abre y funciona; no hace ninguna petición de red.                                   |
| C02 | Reconstrucción en Claude con una cuenta independiente (PROMPT.md) | Mismas pantallas, fórmulas y resultados de los casos.                               |
| C03 | Exportar JSON y volver a importarlo                               | Los datos se conservan; una versión de esquema distinta de 1 se rechaza.            |
| C04 | Cambiar ES/EN; ver a 390 px y 1440 px                             | Textos traducidos sin cambiar datos; sin desplazamiento horizontal global a 390 px. |
| C05 | Entradas no válidas y textos con HTML (`<img src=x onerror=…>`)   | Error visible y estado intacto; el HTML se muestra como texto, no se ejecuta.       |
| C06 | Uso completo de todas las pantallas                               | Sin fallos críticos, bloqueos ni dependencias no declaradas.                        |

## Reglas y fórmulas

- Cuestionario: título de 1 a 100 caracteres; se practica con 1 a 50 preguntas válidas (un borrador puede tener 0).
- Pregunta: enunciado, cuatro opciones distintas y no vacías, `correctIndex` 0–3 y explicación no vacía.
- El intento guarda una copia de las preguntas; salir de Práctica con un intento a medias pide confirmación y lo descarta.
- Cada respuesta se confirma una sola vez; no se avanza sin confirmar. Puntuación = aciertos / total × 100.
- La importación rechaza índices fuera de 0–3, opciones repetidas y preguntas sin explicación.

## Esquema JSON de exportación

```json
{
  "schemaVersion": 1,
  "app": "quiz-studio",
  "appVersion": "1.0.0",
  "data": {
    "quizzes": [
      {
        "id": "QZ1",
        "title": "Seguridad digital",
        "description": "…",
        "questions": [
          {
            "id": "Q1",
            "prompt": "¿Qué ayuda a proteger una cuenta?",
            "options": [
              "Reutilizar clave",
              "MFA",
              "Compartir clave",
              "Desactivar alertas"
            ],
            "correctIndex": 1,
            "explanation": "…"
          }
        ]
      }
    ],
    "attempt": null
  }
}
```

## Limitaciones

- No es una plataforma LMS ni registra notas escolares.
- No recoge datos personales ni calificaciones externas.
- Sin cronómetro ni orden aleatorio: la práctica es determinista.

## Cómo registrar cada ejecución

ID del caso, versión, huella del ZIP, cuenta anonimizada, cliente y plan
de Claude (o navegador y versión), fecha UTC, pasos, resultado esperado y
observado, PASS / FAIL / BLOCKED y evidencia. Los resultados reales de
cada entorno se registran fuera del paquete; no se dan por buenos
entornos no probados.
