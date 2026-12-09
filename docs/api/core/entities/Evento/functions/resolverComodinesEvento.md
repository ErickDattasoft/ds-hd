[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [core/entities/Evento](../README.md) / resolverComodinesEvento

# Function: resolverComodinesEvento()

> **resolverComodinesEvento**(`texto`, `evento`, `inscrito`): `string`

Resuelve los comodines `[nombre] [evento] [fecha] [hora] [sistema] [link] [contacto_nombre]
[contacto_whatsapp]` de un texto cualquiera (plantilla de confirmación o mensaje de
seguimiento) contra los datos del evento y de un inscrito. El WhatsApp de contacto, si falta,
es el de «📤 Se envía desde»; si tampoco hay, el renglón que lo pedía se quita.

## Parameters

### texto

`string`

### evento

`Pick`\<[`Evento`](../classes/Evento.md), `"contactoNombre"` \| `"sistema"` \| `"titulo"` \| `"fechaHora"` \| `"urlWebinar"` \| `"contactoWhatsapp"`\> & `Partial`\<`Pick`\<[`Evento`](../classes/Evento.md), `"lugarNombre"` \| `"lugarDireccion"` \| `"lugarMapsUrl"` \| `"envioWhatsapp"`\>\>

### inscrito

#### nombre

`string`

## Returns

`string`
