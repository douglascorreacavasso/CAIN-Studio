param([switch]$SomenteVerificar,[switch]$TesteOffline)
$ErrorActionPreference='Stop'
function SelecionarRelease($lista,$instalada) {
    $candidatos=@($lista | Where-Object { -not $_.draft -and -not $_.prerelease -and $_.tag_name -match '^studio-r([0-9]{1,4})\.([0-9]{1,4})\.([0-9]{1,4})$' } | ForEach-Object { [pscustomobject]@{ tag=$_.tag_name; version=[version]($_.tag_name.Substring(8)); url=$_.html_url } } | Where-Object { $_.version -gt $instalada -and $_.url -eq ('https://github.com/douglascorreacavasso/CAIN-Studio/releases/tag/'+$_.tag) } | Sort-Object version -Descending)
    if ($candidatos.Count -gt 0) { return $candidatos[0] }
    return $null
}
$current=[version](Get-Content -LiteralPath (Join-Path $PSScriptRoot 'versao.txt') -Raw).Trim()
if($TesteOffline) {
  $base='https://github.com/douglascorreacavasso/CAIN-Studio/releases/tag/'
  $fake=@(
    @{tag_name='v999.0.0';html_url=$base+'v999.0.0';draft=$false;prerelease=$false},
    @{tag_name='studio-r18.0.0';html_url=$base+'studio-r18.0.0';draft=$false;prerelease=$false},
    @{tag_name='studio-r20.0.0';html_url=$base+'studio-r20.0.0';draft=$false;prerelease=$true},
    @{tag_name='studio-r21.0.0';html_url='https://example.invalid/';draft=$false;prerelease=$false},
    @{tag_name='studio-r19.0.1';html_url=$base+'studio-r19.0.1';draft=$false;prerelease=$false})
  $found=SelecionarRelease $fake $current
  if($found.tag -ne 'studio-r19.0.1'){throw 'Falha na selecao de canal'}
  [pscustomobject]@{ok=$true;installed="$current";selected=$found.tag;no_download=$true}|ConvertTo-Json -Compress
  exit 0
}
try {
  $releases=Invoke-RestMethod -Uri 'https://api.github.com/repos/douglascorreacavasso/CAIN-Studio/releases?per_page=100' -Headers @{'User-Agent'='CAIN-Studio-R19-update-check';Accept='application/vnd.github+json'} -TimeoutSec 20
  $r=SelecionarRelease $releases $current
  if ($null -eq $r) {
    Write-Output "CAIN Studio $current - não há atualização publicada no canal Studio."
  } else {
    Write-Output "Versão disponível: $($r.version). Abra $($r.url) e confira o SHA-256 publicado antes de instalar."
  }
} catch { Write-Warning "Não foi possível verificar: $($_.Exception.Message)" }
if(-not $SomenteVerificar){ Read-Host 'Enter para fechar' | Out-Null }
