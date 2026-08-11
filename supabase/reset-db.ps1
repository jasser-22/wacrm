param(
    [Parameter(Mandatory = $true)]
    [string]$ConnectionString
)

$scriptPath = Join-Path $PSScriptRoot 'reset-db.sql'

if (-not (Get-Command psql -ErrorAction SilentlyContinue)) {
    throw 'psql no está instalado o no está en PATH.'
}

Write-Host 'Ejecutando limpieza de la base de datos...'
psql "$ConnectionString" -f $scriptPath
Write-Host 'Limpieza completada.'
