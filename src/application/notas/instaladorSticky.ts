import { strToU8, zipSync } from 'fflate';

/**
 * 🔌 Conector de Sticky Notes para Windows: un solo archivo PowerShell que se instala solo.
 *
 * - Se baja como ZIP (Instalar.cmd + conector.ps1). Al instalarlo se copia a
 *   `%LOCALAPPDATA%\DattasoftNotas`, crea una tarea programada (sin permisos de administrador) y
 *   hace la primera sincronización; la tarea lo vuelve a correr con `-Sincronizar` cada 5 minutos,
 *   sin ventanas (por medio de un .vbs).
 * - Solo manda los archivos `notes.sdk_*.db` (cada uno con su `-wal`, donde Sticky Notes guarda lo
 *   más reciente) que cambiaron desde la última vez (si nada cambió no gasta nada) y no instala nada más: PowerShell ya viene en Windows.
 * - Registra el enlace `dattasoft-notas://` (en HKCU, sin administrador): el botón «🔄 Traer
 *   ahora» de Mis notas lo abre y el conector manda las notas en ese momento (`-Sincronizar -Forzar`).
 * - `-Desinstalar` quita la tarea, el enlace y la carpeta.
 *
 * Ojo: el texto no lleva acentos graves (`) ni «${» para poder vivir en una plantilla de JS.
 */
const PLANTILLA = String.raw`# Conector de Sticky Notes -> DATTASOFT (Mis notas)
# Manda tus notas de Sticky Notes a Mis notas del CRM cada 5 minutos.
# Instalar: extrae el ZIP y da doble clic a Instalar.cmd.   Quitar: conector.ps1 -Desinstalar
param([switch]$Sincronizar, [switch]$Forzar, [switch]$Desinstalar)

$Url   = '__URL__'
$Clave = '__CLAVE__'

$ErrorActionPreference = 'Stop'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$Carpeta  = Join-Path $env:LOCALAPPDATA 'DattasoftNotas'
$Script   = Join-Path $Carpeta 'conector.ps1'
$Lanzador = Join-Path $Carpeta 'conector.vbs'
$Ahora    = Join-Path $Carpeta 'ahora.vbs'
$Enlace   = 'HKCU:\Software\Classes\dattasoft-notas'
$Estado   = Join-Path $Carpeta 'estado.txt'
$Bitacora = Join-Path $Carpeta 'conector.log'
$Tarea    = 'DATTASOFT - Sticky Notes a Mis notas'
$Notas    = Join-Path $env:LOCALAPPDATA 'Microsoft\OneNote\16.0\Memory'

function Anotar([string]$texto) {
  $linea = (Get-Date -Format 'yyyy-MM-dd HH:mm:ss') + '  ' + $texto
  Add-Content -Path $Bitacora -Value $linea -Encoding UTF8
  # La bitacora no crece sin fin: se quedan los ultimos 300 renglones.
  $todo = @(Get-Content -Path $Bitacora -Encoding UTF8)
  if ($todo.Count -gt 400) { $todo[-300..-1] | Set-Content -Path $Bitacora -Encoding UTF8 }
}

function Mensaje($err) {
  # Si el CRM contesto con un error, su explicacion viene en el cuerpo (JSON con "detalle").
  if ($err.ErrorDetails -and $err.ErrorDetails.Message) {
    try { return [string](ConvertFrom-Json $err.ErrorDetails.Message).detalle } catch { return [string]$err.ErrorDetails.Message }
  }
  return [string]$err.Exception.Message
}

function Enviar([switch]$Forzar) {
  if (-not (Test-Path $Notas)) { throw "No encontre la carpeta de Sticky Notes: $Notas" }
  # Solo las bases que se usaron en los ultimos 45 dias (las viejas traen notas de hace meses).
  $limite = (Get-Date).AddDays(-45)
  # Con el -wal: Windows a veces no cambia la fecha del .db hasta pasarle lo del -wal.
  $archivos = @(Get-ChildItem -Path $Notas -Filter 'notes.sdk_*.db' | Where-Object {
    $w = Get-Item -Path ($_.FullName + '-wal') -ErrorAction SilentlyContinue
    ($_.Name -like '*.db') -and (($_.LastWriteTime -gt $limite) -or ($w -and $w.LastWriteTime -gt $limite))
  })
  if ($archivos.Count -eq 0) { return 'No hay notas recientes de Sticky Notes' }
  # Cada base va con su -wal (ahi guarda Sticky Notes lo mas reciente antes de pasarlo al .db).
  $conWal = @()
  foreach ($a in $archivos) {
    $conWal += $a
    $w = Get-Item -Path ($a.FullName + '-wal') -ErrorAction SilentlyContinue
    if ($w -and $w.Length -gt 0) { $conWal += $w }
  }
  $archivos = $conWal
  $firma = ($archivos | ForEach-Object { $_.Name + '|' + $_.Length + '|' + $_.LastWriteTimeUtc.Ticks }) -join ';'
  if (-not $Forzar -and (Test-Path $Estado) -and ((Get-Content -Path $Estado -Raw).Trim() -eq $firma)) { return $null }
  $lista = @()
  foreach ($a in $archivos) {
    # Se lee aunque Sticky Notes lo tenga abierto.
    $fs = [IO.File]::Open($a.FullName, [IO.FileMode]::Open, [IO.FileAccess]::Read, [IO.FileShare]::ReadWrite)
    try { $ms = New-Object IO.MemoryStream; $fs.CopyTo($ms); $bytes = $ms.ToArray() } finally { $fs.Close() }
    $lista += @{ nombre = $a.Name; base64 = [Convert]::ToBase64String($bytes) }
  }
  $cuerpo = @{ archivos = $lista } | ConvertTo-Json -Depth 4 -Compress
  $r = Invoke-RestMethod -Uri $Url -Method Post -Headers @{ Authorization = 'Bearer ' + $Clave } -ContentType 'application/json; charset=utf-8' -Body ([Text.Encoding]::UTF8.GetBytes($cuerpo)) -TimeoutSec 90 -UseBasicParsing
  Set-Content -Path $Estado -Value $firma -Encoding UTF8
  return [string]$r.resumen
}

if ($Desinstalar) {
  Unregister-ScheduledTask -TaskName $Tarea -Confirm:$false -ErrorAction SilentlyContinue
  Remove-Item -Path $Enlace -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item -Path $Carpeta -Recurse -Force -ErrorAction SilentlyContinue
  Write-Host 'Listo: se quito el conector de Sticky Notes.' -ForegroundColor Green
  Read-Host 'Presiona Enter para cerrar' | Out-Null
  exit 0
}

if ($Sincronizar) {
  try {
    # -Forzar (boton "Traer de Sticky"): manda aunque nada haya cambiado, para que la pagina lo vea.
    $res = Enviar -Forzar:$Forzar
    if ($res) { Anotar ('OK: ' + $res) }
  } catch {
    Anotar ('ERROR: ' + (Mensaje $_))
  }
  exit 0
}

# --- Instalacion ---
try {
  Write-Host ''
  Write-Host '  Conector de Sticky Notes -> DATTASOFT (Mis notas)' -ForegroundColor Cyan
  Write-Host ''
  New-Item -ItemType Directory -Path $Carpeta -Force | Out-Null
  # Se copia a su carpeta (con BOM) para que la tarea programada no dependa de Descargas.
  $origen = $PSCommandPath
  if ($origen -and ($origen -ne $Script)) {
    [IO.File]::WriteAllText($Script, [IO.File]::ReadAllText($origen), (New-Object Text.UTF8Encoding $true))
  }
  Unblock-File -Path $Script -ErrorAction SilentlyContinue
  $vbs = 'CreateObject("WScript.Shell").Run "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""' + $Script + '"" -Sincronizar", 0, False'
  Set-Content -Path $Lanzador -Value $vbs -Encoding ASCII
  Set-Content -Path $Ahora -Value ($vbs.Replace('-Sincronizar"', '-Sincronizar -Forzar"')) -Encoding ASCII
  # Enlace dattasoft-notas:// para el boton "Traer de Sticky" de Mis notas.
  New-Item -Path ($Enlace + '\shell\open\command') -Force | Out-Null
  Set-ItemProperty -Path $Enlace -Name '(default)' -Value 'URL:DATTASOFT Mis notas'
  Set-ItemProperty -Path $Enlace -Name 'URL Protocol' -Value ''
  Set-ItemProperty -Path ($Enlace + '\shell\open\command') -Name '(default)' -Value ('wscript.exe "' + $Ahora + '"')
  Remove-Item -Path $Estado -Force -ErrorAction SilentlyContinue

  $accion  = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument ('"' + $Lanzador + '"')
  $cada5   = New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(1) -RepetitionInterval (New-TimeSpan -Minutes 5)
  $alEntrar = New-ScheduledTaskTrigger -AtLogOn -User ($env:USERDOMAIN + '\' + $env:USERNAME)
  $ajustes = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit (New-TimeSpan -Minutes 5) -MultipleInstances IgnoreNew
  Register-ScheduledTask -TaskName $Tarea -Action $accion -Trigger @($cada5, $alEntrar) -Settings $ajustes -Description 'Manda tus notas de Sticky Notes a Mis notas del CRM DATTASOFT' -Force | Out-Null

  Write-Host '  Mandando tus notas por primera vez...'
  $res = Enviar -Forzar
  Anotar ('Instalado. ' + $res)
  Write-Host ''
  Write-Host ('  Listo: ' + $res) -ForegroundColor Green
  Write-Host '  Desde ahora tus notas llegan solas a Mis notas cada 5 minutos.' -ForegroundColor Green
  Write-Host '  Si no quieres esperar, usa el boton "Traer de Sticky" en Mis notas.' -ForegroundColor Green
  Write-Host ('  (Bitacora: ' + $Bitacora + ')')
} catch {
  Write-Host ''
  Write-Host ('  No se pudo: ' + (Mensaje $_)) -ForegroundColor Red
  Write-Host '  Mientras tanto puedes usar "Importar archivo" en Mis notas.' -ForegroundColor Yellow
}
Write-Host ''
Read-Host 'Presiona Enter para cerrar' | Out-Null
`;

/** Texto para meter dentro de comillas simples de PowerShell. */
const psTexto = (v: string): string => v.replace(/'/g, "''");

/** Solo abre el conector con PowerShell (y avisa si no se extrajo el ZIP). */
const INSTALAR_CMD = [
  '@echo off',
  'rem DATTASOFT - Conector de Sticky Notes: instala conector.ps1 (que viene en este mismo ZIP).',
  'if not exist "%~dp0conector.ps1" (',
  '  echo Primero extrae el ZIP: clic derecho al archivo .zip, "Extraer todo", y luego doble clic a Instalar.cmd',
  '  pause',
  '  exit /b 1',
  ')',
  'powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0conector.ps1"',
  '',
].join('\r\n');

const LEEME = [
  'Conector de Sticky Notes -> DATTASOFT (Mis notas)',
  '',
  '1. Clic derecho a este ZIP -> "Extraer todo..." -> "Extraer".',
  '2. En la carpeta que se abre, doble clic a Instalar.cmd.',
  '   Si Windows dice "Windows protegio su PC": "Mas informacion" -> "Ejecutar de todas formas".',
  '3. Se abre una ventana que dice cuantas notas mando. Listo: cada 5 minutos manda tus notas solo.',
  '',
  'conector.ps1 trae tu clave personal: no lo compartas. Despues de instalar puedes borrar esta carpeta.',
  '',
].join('\r\n');

/**
 * El conector como ZIP: `Instalar.cmd` (unas líneas que abren el script con PowerShell; Windows
 * trae bloqueados los .ps1 descargados), `conector.ps1` con la dirección del CRM y la clave de la
 * persona ya puestas, y `LEEME.txt`. Antes era un solo .cmd que también era PowerShell, pero
 * Windows Defender lo marcaba como virus. El texto es ASCII, con saltos CRLF; el .ps1 con BOM.
 */
export function instaladorStickyZip(opts: { url: string; clave: string }): Uint8Array {
  const ps1 = PLANTILLA.replace('__URL__', psTexto(opts.url)).replace('__CLAVE__', psTexto(opts.clave)).replace(/\r?\n/g, '\r\n');
  return zipSync({
    'conector-sticky-notes/Instalar.cmd': strToU8(INSTALAR_CMD),
    'conector-sticky-notes/conector.ps1': strToU8(`\uFEFF${ps1}`),
    'conector-sticky-notes/LEEME.txt': strToU8(LEEME),
  });
}
