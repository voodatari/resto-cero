# descargar-musica.ps1 - Baja de Pixabay la musica propia de Resto Cero y la deja en la carpeta music\
# (la que esta al lado de este script) con el nombre que busca el juego: menu.mp3, prados.mp3 ... final.mp3.
# El juego usa cada pista en cuanto esta; las que falten siguen sonando con la musica provisional.
#
# Uso (doble clic en descargar-musica.bat, o en PowerShell desde esta carpeta):
#     powershell -ExecutionPolicy Bypass -File .\descargar-musica.ps1
# Opciones: -Forzar       vuelve a bajar aunque ya este la pista
#           -SoloDirecto  no abre el navegador si Pixabay rechaza la descarga directa
#
# Primero intenta bajar el MP3 directamente desde la pagina de cada pista. Si Pixabay lo rechaza (solo deja
# navegadores), abre la pagina en tu navegador: pulsa "Download" y el script recoge el fichero de Descargas.
# Licencia: Pixabay Content License (uso libre, sin obligacion de atribucion). Los autores quedan en
# music\creditos-musica.txt.
param([switch]$Forzar, [switch]$SoloDirecto)

$pistas = @(
  @{ n = "menu";      t = "Game Background - Fun and Uplifting Adventure Music"; a = "Cyberwave-Orchestra";  u = "https://pixabay.com/music/cartoons-game-background-fun-and-uplifting-adventure-music-248805/" },
  @{ n = "prados";    t = "Whistle - Cute Whistle Ukulele Music";                a = "STAROSTIN";            u = "https://pixabay.com/music/happy-childrens-tunes-whistle-cute-whistle-ukulele-music-260576/" },
  @{ n = "muelle";    t = "The Jolly Roger";                                     a = "melodyayresgriffiths"; u = "https://pixabay.com/music/folk-the-jolly-roger-pirate-harpsichord-dance-instrumental-flute-upbeat-378333/" },
  @{ n = "mercado";   t = "Medieval Background";                                 a = "DELOSound";            u = "https://pixabay.com/music/main-title-medieval-background-351307/" },
  @{ n = "cruce";     t = "Ancient World";                                       a = "Lexin_Music";          u = "https://pixabay.com/music/adventure-ancient-world-118017/" },
  @{ n = "volcan";    t = "Volcano";                                             a = "The_Mountain";         u = "https://pixabay.com/music/beautiful-plays-volcano-136100/" },
  @{ n = "ciudadela"; t = "Epic Fantasy Adventure";                              a = "PaulYudin";            u = "https://pixabay.com/music/main-title-epic-fantasy-adventure-156890/" },
  @{ n = "jefe";      t = "Fast Paced Boss Battle";                              a = "Amaz1ngDragon";        u = "https://pixabay.com/music/video-games-fast-paced-boss-battle-230222/" },
  @{ n = "final";     t = "Triumph Celebration - Upbeat and Fast Music";         a = "Cyberwave-Orchestra";  u = "https://pixabay.com/music/upbeat-triumph-celebration-upbeat-and-fast-music-251992/" }
)

$Destino = Join-Path $PSScriptRoot "music"
New-Item -ItemType Directory -Force -Path $Destino | Out-Null
$Destino = (Resolve-Path $Destino).Path
Write-Host ""
Write-Host "La musica se guardara en: $Destino"
Write-Host ""

[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$ua = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
$descargas = Join-Path $env:USERPROFILE "Downloads"
try { $k = (New-Object -ComObject Shell.Application).NameSpace('shell:Downloads').Self.Path; if ($k -and (Test-Path $k)) { $descargas = $k } } catch {}
$ok = 0; $fallos = @()

function Es-Audio($f) {
  if (-not (Test-Path $f)) { return $false }
  if ((Get-Item $f).Length -lt 100000) { return $false }
  $b = [IO.File]::ReadAllBytes($f) | Select-Object -First 4
  return (($b[0] -eq 0x49 -and $b[1] -eq 0x44 -and $b[2] -eq 0x33) -or ($b[0] -eq 0xFF -and ($b[1] -band 0xE0) -eq 0xE0))
}

# El juego lee music\propias.json para saber que pistas nuevas hay.
function Anotar-Pistas {
  $hay = @($pistas | Where-Object { Es-Audio (Join-Path $Destino ($_.n + ".mp3")) } | ForEach-Object { '"' + $_.n + '"' })
  [IO.File]::WriteAllText((Join-Path $Destino "propias.json"), "[" + ($hay -join ",") + "]")
}

foreach ($p in $pistas) {
  $dst = Join-Path $Destino ($p.n + ".mp3")
  if ((Es-Audio $dst) -and -not $Forzar) { Write-Host ("[ya esta] {0} ({1})" -f $p.n, $p.t); $ok++; continue }
  $id = ($p.u -replace '.*-(\d+)/?$', '$1')
  Write-Host ("[{0}] {1} - {2}" -f $p.n, $p.t, $p.a)
  $bajada = $false
  try {
    $html = (Invoke-WebRequest -Uri $p.u -UserAgent $ua -UseBasicParsing -TimeoutSec 30).Content
    $urls = [regex]::Matches($html, 'https:(?:\\?/){2}cdn\.pixabay\.com(?:\\?/)(?:download(?:\\?/))?audio(?:\\?/)[^"''\s<>]+?\.mp3[^"''\s<>\\]*') | ForEach-Object { $_.Value -replace '\\/', '/' } | Select-Object -Unique
    foreach ($url in ($urls | Sort-Object { if ($_ -match 'download') { 0 } else { 1 } })) {
      try {
        Invoke-WebRequest -Uri $url -UserAgent $ua -Headers @{ Referer = $p.u } -UseBasicParsing -OutFile $dst -TimeoutSec 120
        if (Es-Audio $dst) { $bajada = $true; break } else { Remove-Item $dst -Force -ErrorAction SilentlyContinue }
      } catch { Remove-Item $dst -Force -ErrorAction SilentlyContinue }
    }
  } catch { }
  if (-not $bajada -and -not $SoloDirecto) {
    Write-Host "   Pixabay no deja bajarlo directamente: se abre la pagina en el navegador. Pulsa 'Download' (descarga gratuita)."
    Write-Host "   El script espera el fichero en $descargas (hasta 5 minutos; Ctrl+C para cancelar)."
    $antes = Get-Date
    Start-Process $p.u
    for ($s = 0; $s -lt 300 -and -not $bajada; $s += 2) {
      Start-Sleep -Seconds 2
      $f = Get-ChildItem -Path $descargas -File -Filter "*.mp3" -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt $antes -and $_.Name -match ("-" + $id + "\.mp3$") } | Select-Object -First 1
      if (-not $f) { $f = Get-ChildItem -Path $descargas -File -Filter "*.mp3" -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt $antes } | Sort-Object LastWriteTime -Descending | Select-Object -First 1 }
      if ($f -and (Es-Audio $f.FullName)) { Start-Sleep -Seconds 1; Copy-Item $f.FullName $dst -Force; $bajada = $true; Write-Host ("   recogido de Descargas: " + $f.Name) }
    }
  }
  if ($bajada) { Write-Host ("   -> " + $dst); $ok++; Anotar-Pistas } else { Write-Host ("   no se pudo: guardalo tu como " + $dst); $fallos += $p.n }
}

Anotar-Pistas
$cred = @("Musica propia de Resto Cero - Pixabay Content License (https://pixabay.com/service/license-summary/)", "")
foreach ($p in $pistas) { $cred += ("{0}.mp3: ""{1}"" de {2} - {3}" -f $p.n, $p.t, $p.a, $p.u) }
$cred | Set-Content -Path (Join-Path $Destino "creditos-musica.txt") -Encoding UTF8
Write-Host ""
Write-Host ("Listo: {0} de {1} pistas en {2}" -f $ok, $pistas.Count, $Destino)
if ($fallos.Count) { Write-Host ("Faltan: " + ($fallos -join ", ")) }
Write-Host "Las que falten siguen sonando con la musica provisional."
Write-Host "Para que suenen tambien en la web, hay que volver a subir el juego."
