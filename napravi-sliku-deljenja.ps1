$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
Push-Location $PSScriptRoot
try {
    $mapJson = @'
const d3 = require("./vendor/dist/d3.min.js");
require("./vendor/karta.js");
const outline = globalThis.obris;
const events = require("./data/dogadjaji.json");
const counts = d3.rollup(events, rows => rows.length, row => row.mesto);
const projection = d3.geoMercator().fitExtent([[645,75],[1102,554]], outline);
const cities = [
  ["Subotica",19.67,46.10,638,82,true],
  ["Bečej",20.03,45.62,986,118,false],
  ["Novi Sad",19.84,45.26,638,161,true],
  ["Stara Pazova",20.16,44.99,700,211,true],
  ["Beograd",20.46,44.81,1007,192,false],
  ["Smederevo",20.93,44.66,1025,255,false],
  ["Čačak",20.35,43.89,685,325,true],
  ["Niš",21.90,43.32,1075,385,false],
  ["Vladičin Han",22.06,42.71,1038,481,false]
];
const names = new Set(cities.map(([name]) => name));
const local = events.filter(row => row.mesto !== "Širi obuhvat");
if (local.some(row => !names.has(row.mesto))) throw Error("Nedostaje lokacija na karti");
console.log(JSON.stringify({
  total: events.length,
  local: local.length,
  rings: outline.coordinates.flatMap(polygon => polygon.map(ring => ring.map(projection))),
  cities: cities.filter(([name]) => counts.has(name)).map(([name,lon,lat,labelX,labelY,left]) =>
    ({name, point:projection([lon,lat]), labelX, labelY, left, count:counts.get(name)}))
}));
'@ | node
    if ($LASTEXITCODE -ne 0) { throw 'Podaci za mapu nisu učitani.' }
    $data = $mapJson | ConvertFrom-Json
    $bitmap = [Drawing.Bitmap]::new(1200, 630)
    $graphics = [Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.TextRenderingHint = [Drawing.Text.TextRenderingHint]::AntiAliasGridFit

    function Color($hex) { [Drawing.ColorTranslator]::FromHtml($hex) }
    function Fill($hex, $x, $y, $width, $height) {
        $brush = [Drawing.SolidBrush]::new((Color $hex))
        try { $graphics.FillRectangle($brush, [single]$x, [single]$y, [single]$width, [single]$height) }
        finally { $brush.Dispose() }
    }
    function Write-CardText($value, $family, $size, $hex, $x, $y, $bold = $false, $alignRight = $false) {
        $style = if ($bold) { [Drawing.FontStyle]::Bold } else { [Drawing.FontStyle]::Regular }
        $font = [Drawing.Font]::new($family, [single]$size, $style, [Drawing.GraphicsUnit]::Pixel)
        $brush = [Drawing.SolidBrush]::new((Color $hex))
        try {
            if ($alignRight) { $x -= $graphics.MeasureString($value, $font).Width }
            $graphics.DrawString($value, $font, $brush, [single]$x, [single]$y)
        } finally {
            $font.Dispose()
            $brush.Dispose()
        }
    }

    $background = [Drawing.Drawing2D.LinearGradientBrush]::new(
        [Drawing.Rectangle]::new(0, 0, 1200, 630), (Color '#101e2a'), (Color '#203d4e'), [single]18)
    $graphics.FillRectangle($background, 0, 0, 1200, 630)
    $background.Dispose()
    Fill '#a7e3ed' 61 54 46 4
    Write-CardText 'IT ZAJEDNICA SRBIJE' 'Segoe UI' 20 '#b8ebef' 54 75 $true
    Write-CardText 'Javni sistemi' 'Georgia' 72 '#fff8ef' 48 124
    Write-CardText 'pod lupom' 'Georgia' 72 '#fff8ef' 48 204
    Write-CardText 'Dokumentovani IT problemi' 'Segoe UI' 27 '#d0e0e6' 54 303
    Write-CardText 'u javnom sektoru Srbije' 'Segoe UI' 27 '#d0e0e6' 54 339
    Fill '#577180' 61 403 470 1
    Write-CardText ([string]$data.total) 'Georgia' 52 '#ffe0a5' 53 421
    Write-CardText 'dosijea ukupno' 'Segoe UI' 19 '#e1edf0' 55 495
    Write-CardText ([string]$data.local) 'Georgia' 52 '#a7e3ed' 290 421
    Write-CardText 'lokalnih slučajeva' 'Segoe UI' 19 '#e1edf0' 292 495
    Write-CardText 'it-srbija-org.github.io/it-izazovi' 'Segoe UI' 18 '#b7ced8' 56 563

    $shape = [Drawing.Drawing2D.GraphicsPath]::new()
    foreach ($ring in $data.rings) {
        $points = foreach ($point in $ring) { [Drawing.PointF]::new([single]$point[0], [single]$point[1]) }
        if ($points.Count -ge 3) { $shape.AddPolygon([Drawing.PointF[]]$points) }
    }
    $land = [Drawing.SolidBrush]::new((Color '#304f60'))
    $edge = [Drawing.Pen]::new((Color '#769dab'), [single]1.7)
    $graphics.FillPath($land, $shape)
    $graphics.DrawPath($edge, $shape)
    $land.Dispose()
    $edge.Dispose()
    $shape.Dispose()

    $leader = [Drawing.Pen]::new((Color '#a0bdc8'), [single]1.1)
    $dot = [Drawing.SolidBrush]::new((Color '#ffce82'))
    foreach ($city in $data.cities) {
        $x = [single]$city.point[0]
        $y = [single]$city.point[1]
        $xEnd = [single]$city.labelX
        if (-not $city.left) { $xEnd -= 4 }
        $graphics.DrawLine($leader, $x, $y, $xEnd, [single]($city.labelY + 9))
        $radius = [single](5.5 * [Math]::Sqrt($city.count))
        $graphics.FillEllipse($dot, $x - $radius, $y - $radius, 2 * $radius, 2 * $radius)
        Write-CardText "$($city.name) · $($city.count)" 'Segoe UI' 17 '#fff8ef' $city.labelX $city.labelY $true $city.left
    }
    Write-CardText 'Broj dosijea po gradu · Podloga Natural Earth' 'Segoe UI' 15 '#b7ced8' 689 578
    $dot.Dispose()
    $leader.Dispose()
    $graphics.Dispose()
    $bitmap.Save((Join-Path $PSScriptRoot 'assets/javni-sistemi-mapa.png'), [Drawing.Imaging.ImageFormat]::Png)
    $bitmap.Dispose()
} finally {
    Pop-Location
}
