<#
.SYNOPSIS
    Safely imports a verified ExpenseTracker MySQL backup into an empty Railway MySQL database.

.DESCRIPTION
    - Verifies the local backup file exists and contains the mysqldump completion marker.
    - Reads Railway MySQL connection parameters from environment variables or explicit parameters.
    - Refuses to import if the target Railway schema already contains any tables (prevents duplicates).
    - Preserves tables, primary keys, foreign keys, indexes, constraints, AUTO_INCREMENT, and flyway_schema_history.
    - Runs read-only row count and relational integrity verification after import.
    - Never touches or modifies the local expense_tracker_db database.
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $false)]
    [string]$BackupFile,

    [Parameter(Mandatory = $false)]
    [string]$TargetHost = $env:RAILWAY_DB_HOST,

    [Parameter(Mandatory = $false)]
    [string]$TargetPort = $env:RAILWAY_DB_PORT,

    [Parameter(Mandatory = $false)]
    [string]$TargetDatabase = $env:RAILWAY_DB_NAME,

    [Parameter(Mandatory = $false)]
    [string]$TargetUsername = $env:RAILWAY_DB_USERNAME,

    [Parameter(Mandatory = $false)]
    [SecureString]$TargetPassword
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Resolve-MysqlExecutable {
    $candidates = @(
        "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe",
        (Get-Command mysql -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue)
    ) | Where-Object { $_ -and (Test-Path $_) }

    $selected = $candidates | Select-Object -First 1
    if (-not $selected) {
        throw "mysql.exe (MySQL 8+ client) was not found. Install MySQL 8 Client or add mysql.exe to PATH."
    }
    return $selected
}

$repoRoot = Split-Path -Parent $PSScriptRoot
if (-not $BackupFile) {
    $latest = Get-ChildItem -Path (Join-Path $repoRoot "db-backups") -Filter "expense_tracker_db_backup_*.sql" -ErrorAction SilentlyContinue |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1
    if (-not $latest) {
        throw "No backup file found in db-backups/. Run Stage 2 backup first or pass -BackupFile."
    }
    $BackupFile = $latest.FullName
}

if (-not (Test-Path $BackupFile)) {
    throw "Backup file does not exist: $BackupFile"
}

$backupItem = Get-Item $BackupFile
if ($backupItem.Length -le 0) {
    throw "Backup file is empty: $BackupFile"
}

$tailLines = (Get-Content -Path $BackupFile -Tail 5 -Encoding UTF8) -join "`n"
if ($tailLines -notmatch '-- Dump completed on') {
    throw "Backup file appears incomplete (missing '-- Dump completed on' footer): $BackupFile"
}

if (-not $TargetHost) { $TargetHost = Read-Host "Enter Railway MySQL Host (e.g., mainline.proxy.rlwy.net)" }
if (-not $TargetPort) { $TargetPort = Read-Host "Enter Railway MySQL Port (e.g., 3306 or proxy port)" }
if (-not $TargetDatabase) { $TargetDatabase = Read-Host "Enter Railway MySQL Database Name (e.g., railway)" }
if (-not $TargetUsername) { $TargetUsername = Read-Host "Enter Railway MySQL Username (e.g., root)" }

$plainPassword = $null
if ($TargetPassword) {
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($TargetPassword)
    try { $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
} elseif ($env:RAILWAY_DB_PASSWORD) {
    $plainPassword = $env:RAILWAY_DB_PASSWORD
} else {
    $securePrompt = Read-Host "Enter Railway MySQL Password" -AsSecureString
    $bstr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($securePrompt)
    try { $plainPassword = [Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr) } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr) }
}

if (-not $plainPassword) {
    throw "Railway MySQL password is required."
}

$mysql = Resolve-MysqlExecutable
Write-Host "Using MySQL client: $mysql"
Write-Host "Using backup file: $($backupItem.FullName) ($($backupItem.Length) bytes)"
Write-Host "Target Railway endpoint: $TargetHost`:$TargetPort / database '$TargetDatabase'"

$env:MYSQL_PWD = $plainPassword
$plainPassword = $null

try {
    # 1. Verify connectivity and ensure target database is empty before importing
    $existingTablesCount = [int](& $mysql -h $TargetHost -P $TargetPort -u $TargetUsername --ssl-mode=PREFERRED -N -B -e "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = '$TargetDatabase';" $TargetDatabase)
    if ($LASTEXITCODE -ne 0) {
        throw "Unable to connect to Railway MySQL target."
    }

    if ($existingTablesCount -gt 0) {
        throw "Target database '$TargetDatabase' already contains $existingTablesCount table(s). Aborting to prevent duplicate data or overwriting existing tables."
    }

    Write-Host "Target schema '$TargetDatabase' verified empty. Starting UTF-8 SQL import..."

    # 2. Stream SQL dump safely into Railway MySQL using ProcessStartInfo with UTF-8 stdin
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $mysql
    $psi.Arguments = "-h $TargetHost -P $TargetPort -u $TargetUsername --ssl-mode=PREFERRED --default-character-set=utf8mb4 $TargetDatabase"
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.UseShellExecute = $false
    $psi.CreateNoWindow = $true

    $proc = [System.Diagnostics.Process]::Start($psi)
    try {
        $reader = [System.IO.StreamReader]::new($backupItem.FullName, [System.Text.Encoding]::UTF8)
        $writer = [System.IO.StreamWriter]::new($proc.StandardInput.BaseStream, [System.Text.UTF8Encoding]::new($false))
        while (-not $reader.EndOfStream) {
            $writer.WriteLine($reader.ReadLine())
        }
        $writer.Flush()
        $writer.Close()
        $reader.Close()

        $stdout = $proc.StandardOutput.ReadToEnd()
        $stderr = $proc.StandardError.ReadToEnd()
        $proc.WaitForExit()
        if ($proc.ExitCode -ne 0) {
            throw "MySQL import failed (exit $($proc.ExitCode)): $stderr"
        }
        if ($stdout) { Write-Host $stdout }
    } finally {
        $proc.Dispose()
    }

    Write-Host "Import finished cleanly. Running post-migration verification queries..."

    $verifySql = Join-Path $PSScriptRoot "verify-railway-migration.sql"
    if (Test-Path $verifySql) {
        $verifyContent = (Get-Content -Path $verifySql -Raw -Encoding UTF8).Replace('{{TARGET_SCHEMA}}', $TargetDatabase)
        $verifyContent | & $mysql -h $TargetHost -P $TargetPort -u $TargetUsername --ssl-mode=PREFERRED --table $TargetDatabase
        if ($LASTEXITCODE -ne 0) {
            throw "Verification query execution failed."
        }
    }

    Write-Host "Railway MySQL import and verification completed successfully."
} finally {
    Remove-Item Env:\MYSQL_PWD -ErrorAction SilentlyContinue
}
