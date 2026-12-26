# Builds "Spellbook Table (portable).zip" next to this folder, safe to share:
#  • leaves out the data folder (your private browser profile, saved settings, the internet-play tool)
#  • leaves out logs, temporary files and backups saved from the game (spellbook-backup-*.json: your settings and decks)
#  • refuses to build if any file mentions this PC's user name, computer name or home folder
# Run:  powershell -ExecutionPolicy Bypass -File make-shareable-zip.ps1
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem

# (item 182) refresh the "What's new" list from ROADMAP.md when Node.js is available
if (Get-Command node -ErrorAction SilentlyContinue) { Push-Location $PSScriptRoot; try { & node tools\whatsnew.mjs; & node tools\help.mjs } finally { Pop-Location } }

# (1.93.0) the card database that ships with the game (public\cards), so card data works offline on any PC: built when
# missing, refreshed from Scryfall when it's more than a week old. Offline, the copy already here is packed as it is.
if (Get-Command node -ErrorAction SilentlyContinue) {
  Push-Location $PSScriptRoot
  # (every printing of every set is read at once: more memory than Node.js allows by default)
  try { & node --max-old-space-size=8192 tools\bundle-cards.mjs --if-old; if ($LASTEXITCODE -ne 0) { Write-Host 'The card database could not be refreshed; the copy already here is used.' -ForegroundColor Yellow } }
  catch { Write-Host 'The card database could not be refreshed; the copy already here is used.' -ForegroundColor Yellow }
  finally { Pop-Location }
}
if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot 'public\cards\default-cards.jsonl.gz'))) {
  # (a GitHub release is never published without the card database)
  if ($env:GITHUB_ACTIONS) { throw 'Not built: the card database (public\cards) could not be made.' }
  Write-Host 'No card database in public\cards: the package will need an internet connection for card data (run: node tools\bundle-cards.mjs).' -ForegroundColor Yellow }

$root = $PSScriptRoot
$zip  = Join-Path (Split-Path $root -Parent) 'Spellbook Table (portable).zip'
# (Phase 11: always the game's own name, whatever this folder is called)
$top  = 'Spellbook Table'

$files = Get-ChildItem -LiteralPath $root -Recurse -File -Force | Where-Object {
  $rel = $_.FullName.Substring($root.Length + 1)
  # (public\roles holds the Kingdoms role card pictures from your own copy of the role card PDF: that art
  # belongs to Wizards of the Coast and its artists, so it stays on this PC and isn't shared)
  # (.git holds commit history with author names and emails, or in a git worktree the path of the main checkout; .claude, .github and tests are developer tooling)
  -not ($rel -like 'data\*' -or $rel -like '.git\*' -or $rel -eq '.git' -or $rel -like '.claude\*' -or $rel -like '.github\*' -or $rel -like 'tests\*' -or $rel -like 'tools\*' -or $rel -like 'design\*' -or $rel -eq 'jsconfig.json' -or $rel -like '_*\*' -or $rel -like 'public\roles\*' -or $_.Name -like 'spellbook-backup-*.json' -or $_.Name -eq 'running-url.txt' -or $_.Extension -in '.download', '.log', '.tmp', '.zip', '.docx', '.pdf')
}

# Nothing that identifies this PC or its owner may be in the package
$needles = @($env:USERNAME, $env:COMPUTERNAME, $env:USERPROFILE, $env:USERDOMAIN) | Where-Object { $_ -and $_.Length -ge 3 } | Select-Object -Unique
$found = @()
foreach ($f in $files) {
  $bytes = [IO.File]::ReadAllBytes($f.FullName)
  $texts = [Text.Encoding]::UTF8.GetString($bytes), [Text.Encoding]::Unicode.GetString($bytes)
  foreach ($n in $needles) { if ($texts | Where-Object { $_.IndexOf($n, [StringComparison]::OrdinalIgnoreCase) -ge 0 }) { $found += "$($f.FullName.Substring($root.Length + 1)) mentions '$n'" } }
}
if ($found) { $found | ForEach-Object { Write-Host $_ -ForegroundColor Red }; throw 'Not built: remove the personal details above first.' }

if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip -Force }
$fs = [IO.File]::Open($zip, 'Create')
$archive = New-Object IO.Compression.ZipArchive($fs, [IO.Compression.ZipArchiveMode]::Create)
foreach ($f in $files) {
  # Forward slashes, so every unzip tool (Windows, Mac, Linux) reads the paths correctly
  $entry = $archive.CreateEntry("$top/" + $f.FullName.Substring($root.Length + 1).Replace('\', '/'), [IO.Compression.CompressionLevel]::Optimal)
  $out = $entry.Open(); $in = [IO.File]::OpenRead($f.FullName); $in.CopyTo($out); $in.Dispose(); $out.Dispose()
}
$archive.Dispose(); $fs.Dispose()
Write-Host "Built $zip ($($files.Count) files, $([Math]::Round((Get-Item -LiteralPath $zip).Length / 1MB, 2)) MB). No personal details found." -ForegroundColor Green

# (Phase 11) the finished zip is checked: whole, complete, right version, nothing in it that shouldn't be
if (Get-Command node -ErrorAction SilentlyContinue) {
  & node (Join-Path $root 'tools\check-build.mjs') $zip
  if ($LASTEXITCODE -ne 0) { throw 'The zip did not pass its check.' }
}
