[**ds-hd**](../../../../../README.md)

***

[ds-hd](../../../../../README.md) / [core/entities/value-objects/cuotaFirestore](../README.md) / LIMITE\_LECTURAS\_DIA

# Variable: LIMITE\_LECTURAS\_DIA

> `const` **LIMITE\_LECTURAS\_DIA**: `50000` = `50_000`

Cuota diaria gratuita de Firestore (plan Spark): 50 mil lecturas. Firebase la reinicia a la
medianoche del Pacífico (2:00 a.m. en Mérida; 1:00 a.m. mientras EE. UU. tiene horario de
verano), así que el «día» del medidor se corta a esa hora y no a la de México.
