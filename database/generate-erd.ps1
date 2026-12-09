$ErrorActionPreference = 'Stop'
$schema = Join-Path $PSScriptRoot 'schema.sql'
$output = Join-Path $PSScriptRoot 'schema.dbml'
$rawFile = [System.IO.Path]::GetTempFileName()
$npx = if ($env:OS -eq 'Windows_NT') { 'npx.cmd' } else { 'npx' }

try {
    & $npx --yes --package=@dbml/cli@13.1.1 sql2dbml --mysql $schema -o $rawFile
    if ($LASTEXITCODE -ne 0) { throw 'DBML conversion failed.' }

    $erd = [System.IO.File]::ReadAllText($rawFile)
    if ([string]::IsNullOrWhiteSpace($erd)) { throw 'DBML conversion returned no schema.' }
    $primaryKeys = @{}

    # sql2dbml does not infer one-to-one when a single-column foreign key is also the primary key.
    $tablePattern = '(?ms)^Table "(?<table>[^"]+)" \{\r?\n(?<body>.*?)^\}'
    $primaryKeyPattern = '(?m)^  "(?<column>[^"]+)" [^\r\n]*\[[^\]\r\n]*\bpk\b[^\]\r\n]*\]\r?$'
    foreach ($table in [regex]::Matches($erd, $tablePattern)) {
        $keys = [regex]::Matches($table.Groups['body'].Value, $primaryKeyPattern)
        if ($keys.Count -eq 1) {
            $primaryKeys[$table.Groups['table'].Value] = $keys[0].Groups['column'].Value
        }
    }

    $refPattern = '(?m)^(?<ref>Ref [^\r\n]+?) <(?<optional>\??) (?<child>"(?<table>[^"]+)"\."(?<column>[^"]+)")'
    $erd = [regex]::Replace($erd, $refPattern, {
        param($match)
        if ($primaryKeys[$match.Groups['table'].Value] -ne $match.Groups['column'].Value) {
            return $match.Value
        }
        return $match.Groups['ref'].Value + ' -' + $match.Groups['optional'].Value + ' ' + $match.Groups['child'].Value
    })

    [System.IO.File]::WriteAllText($output, $erd)
    Write-Output "Generated $output"
} finally {
    Remove-Item -LiteralPath $rawFile
}
