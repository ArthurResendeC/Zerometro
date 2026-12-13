/** Um catálogo em outro idioma: as mesmas chaves do português, cada uma com o seu texto. */
export type Messages<Source> = { readonly [K in keyof Source]: string };
