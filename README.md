# SeccionPro

Calculadora PWA para electricistas: dimensionado orientativo de seccion de cable, caida de tension e intensidad en lineas monofasicas y trifasicas.

## Funciones

- Calculo por potencia o amperios.
- Seleccion monofasica o trifasica.
- Cobre o aluminio.
- Distancia, voltaje, cos phi y caida maxima configurable.
- Seccion comercial recomendada.
- Comparativa rapida mono/trifasica.
- Historial local en el dispositivo.
- PWA instalable en iPhone y Android.

## Probar en local

```bash
python3 -m http.server 4173
```

Luego abre:

```text
http://localhost:4173/index.html
```

## Publicar en GitHub Pages

1. Crea un repositorio en GitHub llamado `seccionpro`.
2. Sube estos archivos al repositorio.
3. En GitHub, entra en `Settings > Pages`.
4. En `Build and deployment`, selecciona `Deploy from a branch`.
5. Elige la rama `main` y la carpeta `/root`.
6. Guarda los cambios.

El enlace quedara parecido a:

```text
https://TU-USUARIO.github.io/seccionpro/
```
