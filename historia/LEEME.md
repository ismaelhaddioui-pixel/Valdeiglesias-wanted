# La historia de San Martín: guía para escribirla

Esta carpeta es tuya. Aquí está todo lo que dicen los personajes y las misiones nuevas.
No hace falta saber programar: son archivos de texto. Si te equivocas, el juego no se rompe,
simplemente ignora lo que está mal y la prueba automática te dice qué es.

## Archivos

| Archivo | Qué es |
| --- | --- |
| `personajes.yaml` | Las frases de cada personaje cuando hablas con él. |
| `misiones.yaml` | Misiones secundarias nuevas (las ofrece un personaje). Dentro hay un ejemplo explicado. |
| `LISTA.md` | Los ids de todos los personajes y sitios del pueblo. Míralo para saber cómo se llama cada cosa. |

## Cómo se cambia algo (desde el navegador, sin instalar nada)

1. Entra en el archivo en GitHub y pulsa el lápiz (Edit).
2. Haz tus cambios.
3. Abajo, pulsa «Propose changes» y luego «Create pull request».
4. GitHub prueba el juego con tus cambios (tarda unos minutos).
   - Si todo está bien, se publica solo en valdeiglesias.saiid.es.
   - Si algo está mal, sale una cruz roja. Pulsa en «Details» y busca las líneas que empiezan por `Historia:`:
     te dicen el archivo, la misión o el personaje y qué falla. Corrígelo en el mismo PR (lápiz otra vez) y vuelve a probar.

## Reglas para que funcione

- Respeta los espacios del principio de cada línea: así sabe el juego qué va dentro de qué. Usa espacios, no tabuladores.
- Pon cada frase entre comillas `"…"`. Si una frase lleva comillas dobles dentro, usa comillas simples por dentro.
- `{n}` dentro de una frase se cambia por el nombre del jugador.
- No cambies los ids (la palabra antes de los dos puntos en `personajes.yaml`, o `id:` en una misión que ya existe).
- Algunas frases tienen voz grabada. Si cambias el texto, esa frase se queda sin voz (se lee igual).
- Solo se publica sola la historia de quien está en la lista de autores. Si cambias algo fuera de esta carpeta,
  necesitará que Said lo revise.

## Qué viene después

Más adelante se podrán escribir aquí también los capítulos del modo historia (escenas, quién habla y qué misión sigue).
