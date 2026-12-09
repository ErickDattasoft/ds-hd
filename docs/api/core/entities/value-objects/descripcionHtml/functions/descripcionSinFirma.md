[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/entities/value-objects/descripcionHtml](../README.md) / descripcionSinFirma

# Function: descripcionSinFirma()

> **descripcionSinFirma**(`html`): `string`

Descripción en texto plano, con los renglones separados por « | » y sin la firma — para el
Excel de tickets.
La firma se corta desde la despedida («Saludos, favor de confirmar…») y también se quitan los
renglones de contacto que queden al final (CID, Cel., «Soporte ContPAQi»…).

## Parameters

### html

`string`

## Returns

`string`
