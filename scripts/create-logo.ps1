Add-Type -AssemblyName PresentationCore
$projectRoot = Split-Path -Parent $PSScriptRoot
$fontFile = Join-Path $projectRoot 'public/assets/serif.ttf'
$typeface = [System.Windows.Media.GlyphTypeface]::new([Uri]::new($fontFile))
$invariant = [System.Globalization.CultureInfo]::InvariantCulture
function Get-OutlinedText([string]$Text, [double]$Size, [double]$Baseline, [double]$Spacing) {
    $width = 0.0
    foreach ($character in $Text.ToCharArray()) { $glyph = $typeface.CharacterToGlyphMap[[int]$character]; $width += $typeface.AdvanceWidths[$glyph] * $Size + $Spacing }
    $width -= $Spacing
    $position = (800 - $width) / 2
    $paths = [System.Text.StringBuilder]::new()
    foreach ($character in $Text.ToCharArray()) {
        $glyph = $typeface.CharacterToGlyphMap[[int]$character]
        $outline = $typeface.GetGlyphOutline($glyph, $Size, $Size)
        $pathData = [System.Windows.Media.PathGeometry]::CreateFromGeometry($outline).ToString($invariant) -replace '^F[01]', ''
        $pathData = [regex]::Replace($pathData, '[+-]?\d+(?:\.\d+)?(?:[Ee][+-]?\d+)?', { param($number) ([double]::Parse($number.Value, $invariant)).ToString('0.###', $invariant) })
        if ($pathData) { [void]$paths.Append('<path transform="translate(' + $position.ToString('0.###', $invariant) + ' ' + $Baseline.ToString('0.###', $invariant) + ')" d="' + $pathData + '"/>') }
        $position += $typeface.AdvanceWidths[$glyph] * $Size + $Spacing
    }
    return $paths.ToString()
}
$wordPaths = Get-OutlinedText 'soully' 165 245 -4
$tagPaths = Get-OutlinedText 'FLOWERS & LITTLE JOYS' 13.5 306 3.4
$flowerInner = (Get-Content -LiteralPath (Join-Path $projectRoot 'public/assets/flower-mark.svg') -Raw) -replace '^<svg[^>]+>', '' -replace '</svg>\s*$', ''
$flower = '<g transform="translate(380 25) scale(.5)" fill="none" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">' + $flowerInner + '</g>'
$logo = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 370" role="img" aria-label="soully — Flowers and Little Joys"><g fill="#424d3e" stroke="none">' + $wordPaths + $tagPaths + '</g><g stroke="#59664a">' + $flower + '</g></svg>'
$wordmark = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 100 800 200" role="img" aria-label="soully"><g fill="#424d3e">' + $wordPaths + '</g></svg>'
[System.IO.File]::WriteAllText((Join-Path $projectRoot 'public/assets/soully-logo.svg'), $logo, [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText((Join-Path $projectRoot 'public/assets/soully-logo-cream.svg'), ($logo -replace '#424d3e', '#faf8f2' -replace '#59664a', '#e1e6d2'), [System.Text.UTF8Encoding]::new($false))
[System.IO.File]::WriteAllText((Join-Path $projectRoot 'public/assets/soully-wordmark.svg'), $wordmark, [System.Text.UTF8Encoding]::new($false))
Write-Output 'Created three scalable outlined soully logo files.'
