param(
  [int]$StartPort = 8080,
  [int]$EndPort = 8090,
  [switch]$NoBrowser
)

$ErrorActionPreference = "Stop"
$rootPath = [System.IO.Path]::GetFullPath($PSScriptRoot)

$mimeTypes = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".json" = "application/json; charset=utf-8"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".jpeg" = "image/jpeg"
  ".svg"  = "image/svg+xml"
  ".ico"  = "image/x-icon"
}

$listener = $null
$boundPort = $null

for ($port = $StartPort; $port -le $EndPort; $port++) {
  $candidate = New-Object System.Net.HttpListener
  $candidate.Prefixes.Add("http://localhost:$port/")
  try {
    $candidate.Start()
    $listener = $candidate
    $boundPort = $port
    break
  } catch {
    $candidate.Close()
  }
}

if (-not $listener) {
  Write-Host "Nao foi possivel iniciar o servidor entre as portas $StartPort e $EndPort." -ForegroundColor Red
  Read-Host "Prima Enter para sair"
  exit 1
}

$url = "http://localhost:$boundPort/"
Write-Host "==================================================" -ForegroundColor Cyan
Write-Host "  Olhar Amigo em execucao em: $url" -ForegroundColor Green
Write-Host "  Mantenha esta janela aberta enquanto usa a app." -ForegroundColor Yellow
Write-Host "  Para encerrar, feche esta janela ou prima Ctrl+C." -ForegroundColor Gray
Write-Host "==================================================" -ForegroundColor Cyan

if (-not $NoBrowser) {
  Start-Process $url
}

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    $relPath = [System.Uri]::UnescapeDataString($request.Url.AbsolutePath.TrimStart('/'))
    if ([string]::IsNullOrWhiteSpace($relPath)) {
      $relPath = "index.html"
    }

    if (($request.HttpMethod -eq "POST") -and ($relPath -ieq "__shutdown")) {
      $okBytes = [System.Text.Encoding]::UTF8.GetBytes('{"ok":true}')
      $response.ContentType = "application/json; charset=utf-8"
      $response.ContentLength64 = $okBytes.Length
      $response.OutputStream.Write($okBytes, 0, $okBytes.Length)
      $response.OutputStream.Close()
      Write-Host "Olhar Amigo encerrado pelo utilizador." -ForegroundColor Yellow
      break
    }

    $safeRel = $relPath -replace '/', '\'
    $fullPath = [System.IO.Path]::GetFullPath((Join-Path $rootPath $safeRel))

    if (-not $fullPath.StartsWith($rootPath, [System.StringComparison]::OrdinalIgnoreCase)) {
      $response.StatusCode = 403
      $response.Close()
      continue
    }

    if ((Test-Path -LiteralPath $fullPath -PathType Leaf)) {
      $ext = [System.IO.Path]::GetExtension($fullPath).ToLowerInvariant()
      $contentType = $mimeTypes[$ext]
      if (-not $contentType) { $contentType = "application/octet-stream" }

      $bytes = [System.IO.File]::ReadAllBytes($fullPath)
      $response.ContentType = $contentType
      $response.ContentLength64 = $bytes.Length
      $response.Headers.Add("Cache-Control", "no-store")
      $response.OutputStream.Write($bytes, 0, $bytes.Length)
    } elseif ($safeRel -ieq "config.local.js") {
      $stub = [System.Text.Encoding]::UTF8.GetBytes("// config.local.js opcional")
      $response.ContentType = "application/javascript; charset=utf-8"
      $response.ContentLength64 = $stub.Length
      $response.OutputStream.Write($stub, 0, $stub.Length)
    } else {
      $response.StatusCode = 404
      $notFound = [System.Text.Encoding]::UTF8.GetBytes("Ficheiro nao encontrado.")
      $response.ContentType = "text/plain; charset=utf-8"
      $response.ContentLength64 = $notFound.Length
      $response.OutputStream.Write($notFound, 0, $notFound.Length)
    }

    $response.OutputStream.Close()
  }
} finally {
  if ($listener) {
    $listener.Stop()
    $listener.Close()
  }
}
