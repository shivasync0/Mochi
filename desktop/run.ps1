param([switch]$EnvironmentOnly)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$vc = Get-Item 'C:/Program Files*/Microsoft Visual Studio/*/*/VC/Tools/MSVC/*' | Sort-Object Name -Descending | Select-Object -First 1
if (!$vc) { throw 'Install Visual Studio Build Tools with Desktop development with C++.' }
$cache = Join-Path $env:LOCALAPPDATA 'MochiBuild/10.0.26100.9457'
$version = Split-Path $cache -Leaf
foreach ($package in 'microsoft.windows.sdk.cpp.x64','microsoft.windows.sdk.cpp') {
    $folder = Join-Path $cache $package
    if (!(Test-Path "$folder/ready")) {
        New-Item -ItemType Directory -Force $folder | Out-Null
        curl.exe -fL --retry 3 "https://api.nuget.org/v3-flatcontainer/$package/$version/$package.$version.nupkg" -o "$folder.zip"
        if ($LASTEXITCODE) { throw "Download failed for $package" }
        tar.exe -xf "$folder.zip" -C $folder
        if ($LASTEXITCODE) { throw "Extraction failed for $package" }
        New-Item -ItemType File "$folder/ready" | Out-Null
    }
}
$libs = "$cache/microsoft.windows.sdk.cpp.x64/c"
$sdk = "$cache/microsoft.windows.sdk.cpp/c"
$env:Path = "$vc/bin/Hostx64/x64;$sdk/bin/10.0.26100.0/x64;$env:Path"
$env:LIB = "$vc/lib/x64;$libs/um/x64;$libs/ucrt/x64"
$env:INCLUDE = "$vc/include;$sdk/Include/10.0.26100.0/um;$sdk/Include/10.0.26100.0/shared;$sdk/Include/10.0.26100.0/ucrt"
$env:CARGO_BUILD_JOBS = '4'
if ($EnvironmentOnly) { return }
npm.cmd run tauri dev
exit $LASTEXITCODE
