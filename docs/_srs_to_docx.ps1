param(
  [string]$SourceName = "SRS.md",
  [string]$OutName = "TIRDO-ICT-SRS-001.docx",
  [string]$HeaderLine = "TIRDO/ICT/SRS/001    Software Requirements Specification    Version 1.0",
  [string]$FooterLabel = "Official — internal          Page ",
  [string]$DocTitle = "Software Requirements Specification — TIRDO Public Website and Digital Services Portal",
  [string]$DocSubject = "TIRDO/ICT/SRS/001 Version 1.0"
)
$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$mdPath = Join-Path $root $SourceName
$docxPath = Join-Path $root $OutName
$work = Join-Path $root "_docx_build"
if (Test-Path $work) { Remove-Item $work -Recurse -Force }
New-Item -ItemType Directory -Path $work | Out-Null
New-Item -ItemType Directory -Path (Join-Path $work "_rels") | Out-Null
New-Item -ItemType Directory -Path (Join-Path $work "word\_rels") | Out-Null

function XmlEscape([string]$text) {
  if ($null -eq $text) { return "" }
  return ($text -replace '&', '&amp;' -replace '<', '&lt;' -replace '>', '&gt;')
}

function Runs([string]$text, [string]$extraPr) {
  $text = [regex]::Replace($text, '\[([^\]]+)\]\([^)]+\)', '$1')
  $pattern = '(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)'
  $parts = [regex]::Split($text, $pattern)
  $xml = ""
  foreach ($part in $parts) {
    if ($part -eq "") { continue }
    $pr = $extraPr
    $value = $part
    if ($part -match '^\*\*([^*]+)\*\*$') { $pr += "<w:b/>"; $value = $Matches[1] }
    elseif ($part -match '^\*([^*]+)\*$') { $pr += "<w:i/>"; $value = $Matches[1] }
    elseif ($part -match '^`([^`]+)`$') { $pr += "<w:rFonts w:ascii=`"Consolas`" w:hAnsi=`"Consolas`"/>"; $value = $Matches[1] }
    $space = ""
    if ($value -match '^\s' -or $value -match '\s$') { $space = ' xml:space="preserve"' }
    $xml += "<w:r><w:rPr>$pr</w:rPr><w:t$space>$(XmlEscape $value)</w:t></w:r>"
  }
  if ($xml -eq "") { $xml = "<w:r><w:t></w:t></w:r>" }
  return $xml
}

function Para([string]$text, [string]$style) {
  $pPr = ""
  if ($style) { $pPr = "<w:pPr><w:pStyle w:val=`"$style`"/></w:pPr>" }
  return "<w:p>$pPr$(Runs $text '')</w:p>"
}

$body = New-Object System.Text.StringBuilder
[void]$body.AppendLine((Para "UNITED REPUBLIC OF TANZANIA" "CoverKicker"))
[void]$body.AppendLine((Para "TANZANIA INDUSTRIAL RESEARCH AND DEVELOPMENT ORGANIZATION" "CoverKicker"))

$lines = Get-Content -Path $mdPath -Encoding UTF8
$i = 0
$inCode = $false
$code = New-Object System.Collections.Generic.List[string]
$inTable = $false
$headerIdx = -1
$rows = New-Object System.Collections.Generic.List[object]

function Flush-Table([System.Text.StringBuilder]$body, $rows, [int]$headerIdx) {
  $kept = @()
  $newHeader = -1
  for ($n = 0; $n -lt $rows.Count; $n++) {
    $joined = (@($rows[$n]) | ForEach-Object { "$_" }) -join ""
    if ($joined.Trim() -eq "") { continue }
    if ($n -eq $headerIdx) { $newHeader = $kept.Count }
    $kept += ,$rows[$n]
  }
  if ($kept.Count -eq 0) { $rows.Clear(); return }
  $cols = ($kept | ForEach-Object { @($_).Count } | Measure-Object -Maximum).Maximum
  [void]$body.AppendLine("<w:tbl><w:tblPr><w:tblW w:w=`"5000`" w:type=`"pct`"/><w:tblBorders><w:top w:val=`"single`" w:sz=`"4`" w:color=`"8AA0C4`"/><w:left w:val=`"single`" w:sz=`"4`" w:color=`"8AA0C4`"/><w:bottom w:val=`"single`" w:sz=`"4`" w:color=`"8AA0C4`"/><w:right w:val=`"single`" w:sz=`"4`" w:color=`"8AA0C4`"/><w:insideH w:val=`"single`" w:sz=`"4`" w:color=`"8AA0C4`"/><w:insideV w:val=`"single`" w:sz=`"4`" w:color=`"8AA0C4`"/></w:tblBorders></w:tblPr>")
  for ($r = 0; $r -lt $kept.Count; $r++) {
    $row = @($kept[$r])
    [void]$body.AppendLine("<w:tr>")
    for ($c = 0; $c -lt $cols; $c++) {
      $cell = if ($c -lt $row.Count) { [string]$row[$c] } else { "" }
      $shd = ""
      $extra = ""
      if ($r -eq $newHeader) { $shd = "<w:shd w:val=`"clear`" w:color=`"auto`" w:fill=`"2D4A84`"/>"; $extra = "<w:b/><w:color w:val=`"FFFFFF`"/>" }
      [void]$body.AppendLine("<w:tc><w:tcPr>$shd<w:tcMar><w:top w:w=`"60`" w:type=`"dxa`"/><w:left w:w=`"80`" w:type=`"dxa`"/><w:bottom w:w=`"60`" w:type=`"dxa`"/><w:right w:w=`"80`" w:type=`"dxa`"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:after=`"0`"/></w:pPr>$(Runs $cell $extra)</w:p></w:tc>")
    }
    [void]$body.AppendLine("</w:tr>")
  }
  [void]$body.AppendLine("</w:tbl>")
  [void]$body.AppendLine((Para "" "Tight"))
  $rows.Clear()
}

while ($i -lt $lines.Count) {
  $line = $lines[$i]
  $i++
  if ($inCode) {
    if ($line -match '^```') {
      $inCode = $false
      foreach ($cl in $code) { [void]$body.AppendLine((Para $cl "Code")) }
      if ($code.Count -eq 0) { [void]$body.AppendLine((Para "" "Code")) }
      $code.Clear()
    } else { $code.Add($line) }
    continue
  }
  if ($line -match '^```') { if ($inTable) { Flush-Table $body $rows $headerIdx; $inTable = $false; $headerIdx = -1 }; $inCode = $true; continue }
  if ($line -match '^\s*\|') {
    if ($line -match '^\s*\|?\s*:?-{3,}') { $headerIdx = $rows.Count - 1; continue }
    $parts = $line.Trim().Trim('|') -split '\|'
    $cells = @(foreach ($p in $parts) { $p.Trim() })
    $rows.Add((,$cells))
    $inTable = $true
    continue
  }
  if ($inTable) { Flush-Table $body $rows $headerIdx; $inTable = $false; $headerIdx = -1 }
  if ($line.Trim() -eq "" -or $line -match '^---\s*$') { continue }
  if ($line -match '^####\s+(.*)$') { [void]$body.AppendLine((Para $Matches[1] "Heading4")); continue }
  if ($line -match '^###\s+(.*)$') { [void]$body.AppendLine((Para $Matches[1] "Heading3")); continue }
  if ($line -match '^##\s+(.*)$') { [void]$body.AppendLine((Para $Matches[1] "Heading2")); continue }
  if ($line -match '^#\s+(.*)$') { [void]$body.AppendLine((Para $Matches[1] "Heading1")); continue }
  if ($line -match '^\s*[-*]\s+(.*)$') { [void]$body.AppendLine((Para ("•  " + $Matches[1]) "List")); continue }
  if ($line -match '^\s*\d+\.\s+(.*)$') { [void]$body.AppendLine((Para ($Matches[0].Trim()) "List")); continue }
  [void]$body.AppendLine((Para $line "Normal"))
}
if ($inTable) { Flush-Table $body $rows $headerIdx }

$sect = @"
<w:sectPr>
  <w:headerReference w:type="default" r:id="rId2"/>
  <w:footerReference w:type="default" r:id="rId3"/>
  <w:pgSz w:w="11906" w:h="16838"/>
  <w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1247" w:header="568" w:footer="568" w:gutter="0"/>
</w:sectPr>
"@

$document = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
$($body.ToString())
$sect
  </w:body>
</w:document>
"@

$styles = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="160" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>
  <w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="0" w:after="120"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="2D4A84"/><w:sz w:val="40"/><w:szCs w:val="40"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="360" w:after="120"/><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="1" w:color="2D4A84"/></w:pBdr></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="2D4A84"/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="280" w:after="80"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="2D4A84"/><w:sz w:val="26"/><w:szCs w:val="26"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Heading4"><w:name w:val="heading 4"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="220" w:after="60"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="1F355F"/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="CoverKicker"><w:name w:val="Cover kicker"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="40"/></w:pPr><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:b/><w:color w:val="2D4A84"/><w:spacing w:val="28"/><w:sz w:val="22"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="List"><w:name w:val="List item"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="420" w:hanging="280"/><w:spacing w:after="60"/></w:pPr></w:style>
  <w:style w:type="paragraph" w:styleId="Code"><w:name w:val="Code"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/><w:shd w:val="clear" w:color="auto" w:fill="F4F6FA"/></w:pPr><w:rPr><w:rFonts w:ascii="Consolas" w:hAnsi="Consolas"/><w:sz w:val="18"/><w:szCs w:val="18"/></w:rPr></w:style>
  <w:style w:type="paragraph" w:styleId="Tight"><w:name w:val="Tight"/><w:basedOn w:val="Normal"/><w:pPr><w:spacing w:after="80"/></w:pPr></w:style>
</w:styles>
"@

$header = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:hdr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="2D4A84"/></w:pBdr></w:pPr>
    <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="18"/><w:color w:val="2D4A84"/></w:rPr><w:t>$(XmlEscape $HeaderLine)</w:t></w:r>
  </w:p>
</w:hdr>
"@

$footer = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:p>
    <w:pPr><w:pBdr><w:top w:val="single" w:sz="6" w:space="1" w:color="2D4A84"/></w:pBdr></w:pPr>
    <w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/><w:sz w:val="18"/><w:color w:val="666666"/></w:rPr><w:t xml:space="preserve">$(XmlEscape $FooterLabel)</w:t></w:r>
    <w:r><w:fldChar w:fldCharType="begin"/></w:r>
    <w:r><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r>
    <w:r><w:fldChar w:fldCharType="end"/></w:r>
  </w:p>
</w:ftr>
"@

$contentTypes = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
  <Override PartName="/word/header1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.header+xml"/>
  <Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/>
  <Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>
</Types>
"@

$rels = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>
</Relationships>
"@

$docRels = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/header" Target="header1.xml"/>
  <Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>
</Relationships>
"@

$core = @"
<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
  <dc:title>$(XmlEscape $DocTitle)</dc:title>
  <dc:subject>$(XmlEscape $DocSubject)</dc:subject>
  <dc:creator>Systems Analyst, ICT Department, TIRDO</dc:creator>
  <cp:lastModifiedBy>Systems Analyst, ICT Department, TIRDO</cp:lastModifiedBy>
  <dcterms:created xsi:type="dcterms:W3CDTF">2026-12-11T00:00:00Z</dcterms:created>
  <dcterms:modified xsi:type="dcterms:W3CDTF">2026-12-11T00:00:00Z</dcterms:modified>
</cp:coreProperties>
"@

$utf8 = New-Object System.Text.UTF8Encoding $false
[System.IO.File]::WriteAllText((Join-Path $work "[Content_Types].xml"), $contentTypes.Trim(), $utf8)
[System.IO.File]::WriteAllText((Join-Path $work "_rels\.rels"), $rels.Trim(), $utf8)
[System.IO.File]::WriteAllText((Join-Path $work "word\document.xml"), $document.Trim(), $utf8)
[System.IO.File]::WriteAllText((Join-Path $work "word\styles.xml"), $styles.Trim(), $utf8)
[System.IO.File]::WriteAllText((Join-Path $work "word\header1.xml"), $header.Trim(), $utf8)
[System.IO.File]::WriteAllText((Join-Path $work "word\footer1.xml"), $footer.Trim(), $utf8)
[System.IO.File]::WriteAllText((Join-Path $work "word\_rels\document.xml.rels"), $docRels.Trim(), $utf8)
New-Item -ItemType Directory -Path (Join-Path $work "docProps") | Out-Null
[System.IO.File]::WriteAllText((Join-Path $work "docProps\core.xml"), $core.Trim(), $utf8)

# Validate XML before packing.
$xmlFiles = Get-ChildItem $work -Recurse -Filter *.xml
foreach ($f in $xmlFiles) {
  $reader = [System.Xml.XmlReader]::Create($f.FullName)
  try { while ($reader.Read()) {} } finally { $reader.Close() }
}

if (Test-Path $docxPath) { Remove-Item $docxPath -Force }
$zip = [System.IO.Compression.ZipFile]::Open($docxPath, [System.IO.Compression.ZipArchiveMode]::Create)
try {
  $files = Get-ChildItem $work -Recurse -File
  foreach ($f in $files) {
    $rel = $f.FullName.Substring($work.Length + 1).Replace('\', '/')
    [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, $rel) | Out-Null
  }
} finally { $zip.Dispose() }

Remove-Item $work -Recurse -Force
Get-Item $docxPath | Select-Object FullName, Length
