Add-Type -AssemblyName PresentationCore
$projectRoot=Split-Path -Parent $PSScriptRoot
$scriptTypeface=[System.Windows.Media.GlyphTypeface]::new([Uri]::new((Join-Path $projectRoot 'public/assets/script.ttf')))
$serifTypeface=[System.Windows.Media.GlyphTypeface]::new([Uri]::new((Join-Path $projectRoot 'public/assets/serif.ttf')))
$culture=[System.Globalization.CultureInfo]::InvariantCulture
function Outlined-Text($Typeface,[string]$Text,[double]$Size,[double]$Baseline,[double]$Spacing){
  $width=0.0
  foreach($character in $Text.ToCharArray()){$glyph=$Typeface.CharacterToGlyphMap[[int]$character];$width+=$Typeface.AdvanceWidths[$glyph]*$Size+$Spacing}
  $width-=$Spacing;$position=(800-$width)/2;$result=[System.Text.StringBuilder]::new()
  foreach($character in $Text.ToCharArray()){
    $glyph=$Typeface.CharacterToGlyphMap[[int]$character]
    $geometry=$Typeface.GetGlyphOutline($glyph,$Size,$Size)
    $data=[System.Windows.Media.PathGeometry]::CreateFromGeometry($geometry).ToString($culture) -replace '^F[01]',''
    $data=[regex]::Replace($data,'[+-]?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?',{param($number)([double]::Parse($number.Value,$culture)).ToString('0.###',$culture)})
    if($data){[void]$result.Append('<path transform="translate('+$position.ToString('0.###',$culture)+' '+$Baseline.ToString('0.###',$culture)+')" d="'+$data+'"/>')}
    $position+=$Typeface.AdvanceWidths[$glyph]*$Size+$Spacing
  }
  return $result.ToString()
}
$word=Outlined-Text $scriptTypeface 'soully' 225 250 -1
$tag=Outlined-Text $serifTypeface 'FLOWERS & GIFTS' 15 321 4
$frame='<g fill="none" stroke="#82966c" stroke-width="1.2"><path d="M402 31C581 30 716 104 716 208S578 385 400 385 84 311 84 208 222 29 402 31Z"/><path d="M400 42C572 41 703 109 704 209S572 374 400 374 96 304 96 209 227 40 400 42Z" stroke-dasharray="1.4 6" opacity=".65"/><path d="M130 284c10-11 16-29 19-43m-9 25c-15-1-18-12-18-12s13 0 18 12Zm7-15c14-3 16-14 16-14s-13 2-16 14ZM665 129c-11 10-17 28-20 42m10-24c16 0 19 11 19 11s-14 0-19-11Zm-7 14c-14 3-17 13-17 13s13-1 17-13Z"/></g>'
$flower='<g transform="translate(376 2) scale(.6)" fill="none" stroke="#657e51" stroke-width="1.5" stroke-linecap="round">'+((Get-Content -LiteralPath (Join-Path $projectRoot 'public/assets/flower-mark.svg') -Raw)-replace '^<svg[^>]+>',''-replace '</svg>\s*$','')+'</g>'
$logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 420" role="img" aria-label="soully | Flowers and Gifts">'+$frame+'<g fill="#53684f">'+$word+$tag+'</g>'+$flower+'</svg>'
$wordmark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 40 800 310" role="img" aria-label="soully"><g fill="#53684f">'+$word+'</g></svg>'
[System.IO.File]::WriteAllText((Join-Path $projectRoot 'public/assets/soully-logo-illustrated.svg'),$logo,[System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText((Join-Path $projectRoot 'public/assets/soully-logo-illustrated-cream.svg'),($logo -replace '#53684f','#faf3e8' -replace '#82966c','#dce1ce' -replace '#657e51','#e3e9cd'),[System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText((Join-Path $projectRoot 'public/assets/soully-wordmark-illustrated.svg'),$wordmark,[System.Text.UTF8Encoding]::new($false))
Write-Output 'Created illustrated soully identity with outlined lettering.'
