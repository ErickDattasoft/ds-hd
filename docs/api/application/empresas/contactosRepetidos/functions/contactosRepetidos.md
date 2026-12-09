[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/empresas/contactosRepetidos](../README.md) / contactosRepetidos

# Function: contactosRepetidos()

> **contactosRepetidos**(`contactos`, `empresa`): [`GrupoRepetido`](../interfaces/GrupoRepetido.md)[]

Contactos activos de una empresa que son la misma persona: mismo correo (principal o
alternativo) o mismo nombre. Se queda el marcado como principal, luego el alternativo, luego el
que tiene cuenta del portal y luego el más completo. No junta dos que tengan cada uno su propia
cuenta del portal (serían dos accesos distintos).

## Parameters

### contactos

[`Contacto`](../../../../core/entities/Contacto/classes/Contacto.md)[]

### empresa

`Pick`\<[`Empresa`](../../../../core/entities/Empresa/classes/Empresa.md), `"contactoPrincipalId"` \| `"contactoAlternativoId"`\>

## Returns

[`GrupoRepetido`](../interfaces/GrupoRepetido.md)[]
