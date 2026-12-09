[**ds-hd**](../../../../README.md)

***

[ds-hd](../../../../README.md) / [application/notas/NotasPersonalesService](../README.md) / NotasDePersona

# Interface: NotasDePersona

Las notas de una persona, ya repartidas como se muestran.

## Properties

### activas

> **activas**: [`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)[]

Activas sin ticket: 📌 fijadas primero, luego la última que se tocó.

***

### conTicket

> **conTicket**: [`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)[]

Activas de las que ya salió algún ticket (🎫), aparte para no capturarlas dos veces.

***

### papelera

> **papelera**: [`NotaPersonal`](../../../../core/entities/NotaPersonal/interfaces/NotaPersonal.md)[]

🗑️ Borradas hace menos de [DIAS\_PAPELERA\_NOTAS](../../../../core/entities/NotaPersonal/variables/DIAS_PAPELERA_NOTAS.md) días, la más reciente primero.
