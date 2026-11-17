Vamos a reorganizar los archivos del proyecto del siguiente modo:

vamos a renombrar "src" como "frontend", y todo lo relacionado a mis archivos de frontend lo vamos a mover a "frontend", incluyendo "out", "nodemodules" y "samples", incluyendo ciertos archivos que se supongo que forman parte del mismo frontend, como tsconfig, tsconfig-tsbuildinfo, package y package-lock, next-env, next.config, eslint.config, y .nvmrc.

Es necesario reestructurar todo de tal forma que pueda ser levantado nuevamente mediante "npm run dev", aunque supongo que eso se hará desde /front/frontend

No olvidar reescribir .gitignore para adaptarlo a la nueva extructura.

Atualizar también el archivo README para adaptarlo a la nueva estructura.