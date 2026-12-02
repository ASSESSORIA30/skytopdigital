# Material del portafolis: com lliurar-lo

La web només mostra projectes amb material **real**. Un projecte sense portada real no apareix
(ni a la portada, ni a /projectes, ni té pàgina pròpia).

## Ordre aprovat
1. `modulardom` — Web ModularDom
2. `crm-assessoria` — CRM Assessoria
3. `whatsapp-ia` — WhatsApp IA
4. `savenergy-ia` — SavEnergy IA
5. `assessoria-3-0` — Web Assessoria 3.0

## Fitxers per projecte (carpeta `media-src/<slug>/`, no es puja al repositori)
| Fitxer | Obligatori | Recomanació |
|---|---|---|
| `cover.png/jpg/webp` | Sí | Captura d’escriptori 16:10, mínim 2000 px d’amplada |
| `desktop.mp4/mov/webm` | Recomanat | Gravació de pantalla 16:10, 15–30 s, 30 fps, navegació i transicions |
| `mobile.mp4/mov/webm` | Opcional | Gravació vertical del mòbil, 15–30 s |
| `mobile-cover.png` | Opcional | Captura vertical del mòbil (si no hi ha vídeo mòbil) |
| `gallery/*.png` | Opcional | Altres captures reals |

**Abans de lliurar-ho**: revisa que no surtin dades personals ni informació confidencial
(noms de clients, correus, telèfons, imports interns). Tapa-les o retalla-les a l’original.

## Generar els fitxers optimitzats
```bash
npm run media:build            # tots els projectes
npm run media:build -- modulardom   # només un
```
Genera a `public/projects/<slug>/`: portada WebP (2000 i 960 px), vídeos WebM (VP9) i MP4 (H.264)
sense àudio i de màxim 30 s, pòsters WebP i un marcador de càrrega borrós. Actualitza
`src/content/portfolio-media.json`. Els textos comercials són a `src/content/portfolio.ts`.

## Com es reprodueixen els vídeos
- Es carreguen només quan el dispositiu s’apropa a la pantalla (`preload="none"`).
- Només en reprodueix un alhora: el més visible.
- Amb moviment reduït, estalvi de dades o connexió 2G/3G es mostra només el pòster.
