The optional inspector embeds a Roboto Medium subset so opening a guide
doesn't need a font request or change the host page's typography. The
source is the Latin variable Roboto file from the docs. The dev bundle
includes its SIL Open Font License. To regenerate with FontTools and Brotli
from the project root, run the following commands.

```sh
fonttools varLib.instancer docs/assets/fonts/roboto.woff2 wght=550 -o /tmp/orbit-roboto.woff2
fonttools subset /tmp/orbit-roboto.woff2 --no-hinting --flavor=woff2 \
  --text='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .#-,:/°×·' \
  --output-file=src/fonts/roboto-guides.woff2
```
