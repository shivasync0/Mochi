# Build locally. Publishing is separate and no certificate trust is changed.
param([switch]$PrepareOnly,[switch]$TestOnly,[switch]$VerifyOnly,[switch]$Beta)
$ErrorActionPreference='Stop'
. "$PSScriptRoot/run.ps1" -EnvironmentOnly
$keys=Join-Path $env:LOCALAPPDATA 'MochiBuild/test-signing'
$out=Join-Path $PSScriptRoot 'src-tauri/target/test-distribution'
if ($Beta) {
 $keys=Join-Path $env:LOCALAPPDATA 'MochiBuild/beta-signing'
 $out=Join-Path $PSScriptRoot 'src-tauri/target/beta-distribution'
}
New-Item -ItemType Directory -Force $keys,$out | Out-Null
$cli=Join-Path $PSScriptRoot 'node_modules/@tauri-apps/cli/tauri.js'
function Get-MochiTestKey([string]$name){
 $path=Join-Path $keys "$name.key"
 if(!(Test-Path -LiteralPath $path)){
    if($Beta){throw "Missing beta signing key for $name. Restore the original signing key before building."}
    node $cli signer generate --ci -w $path | Out-Null
    if($LASTEXITCODE){throw "Key generation failed for $name"}
 }
 if(!(Test-Path -LiteralPath "$path.pub")){throw "Missing test public key"}
 return $path
}
$packs=Get-MochiTestKey 'pack'
$updates=Get-MochiTestKey 'update'
$env:MOCHI_PACK_PUBLIC_KEY=(Get-Content -Raw "$packs.pub").Trim()
$env:MOCHI_TEST_PACKS=$out
$env:TAURI_SIGNING_PRIVATE_KEY_PATH=$packs
$env:TAURI_SIGNING_PRIVATE_KEY=$null
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD=''
foreach($pet in Get-ChildItem ../shared/characters -Directory){
 if(Test-Path -LiteralPath (Join-Path $pet.FullName 'config.json')){
   node tools/pack.mjs $pet.Name $out
   if($LASTEXITCODE){throw "Pack signing failed for $($pet.Name)"}
 }
}
$env:TAURI_SIGNING_PRIVATE_KEY_PATH=$null
$env:TAURI_SIGNING_PRIVATE_KEY=$updates
Import-Module "$PSHOME/Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1"
$cert=Get-ChildItem Cert:\CurrentUser\My | Where-Object {$_.Subject -eq 'CN=Mochi Local Test Only' -and $_.HasPrivateKey -and $_.NotAfter -gt (Get-Date)} | Select-Object -First 1
if(!$cert){
 $cert=New-SelfSignedCertificate -Type CodeSigningCert -Subject 'CN=Mochi Local Test Only' -CertStoreLocation 'Cert:\CurrentUser\My' -KeyExportPolicy NonExportable -HashAlgorithm SHA256 -NotAfter (Get-Date).AddMonths(6)
}
$sign=(Get-Command signtool.exe -ErrorAction Stop).Source
$root='https://github.com/shivasync0/Mochi/releases/latest/download'
if($Beta){
 $root='https://github.com/shivasync0/Mochi/releases/download/windows-beta'
 $pin=(Get-Content -Raw "$PSScriptRoot/beta-updater.pub").Trim()
 if((Get-Content -Raw "$updates.pub").Trim() -cne $pin){throw 'Unexpected beta updater identity'}
}
$config=@{
 plugins=@{updater=@{endpoints=@("$root/latest.json");pubkey=(Get-Content -Raw "$updates.pub").Trim();requireSignedVersion=$true;windows=@{installMode='passive'}}}
 bundle=@{active=$true;targets=@('nsis');createUpdaterArtifacts=$true;windows=@{signCommand=@{cmd=$sign;args=@('sign','/fd','SHA256','/sha1',$cert.Thumbprint,'%1')}}}
}
$file=Join-Path $out 'local-config.json'
[IO.File]::WriteAllText($file,($config|ConvertTo-Json -Depth 10))
Write-Host "Local signing ready. Signed test packs in $out"
if($PrepareOnly){return}
if($TestOnly){
 cargo test --locked --lib --manifest-path src-tauri/Cargo.toml
 exit $LASTEXITCODE
}
if(!$VerifyOnly){
 $env:MOCHI_UPDATE_ENABLED='1'
 node $cli build --ci --bundles nsis --config $file
 if($LASTEXITCODE){throw 'Installer build failed'}
}
$version=(Get-Content -Raw src-tauri/tauri.conf.json | ConvertFrom-Json).version
$installer=Get-Item "src-tauri/target/release/bundle/nsis/Mochi_${version}_x64-setup.exe"
# The bundler signs the packed copy and can restore the unsigned Cargo output.
# Keep a signed standalone test copy without modifying Cargo's files.
$standalone=Join-Path $out 'mochi.exe'
Copy-Item -LiteralPath 'src-tauri/target/release/mochi.exe' -Destination $standalone -Force
if((Get-AuthenticodeSignature -LiteralPath $standalone).Status -eq 'NotSigned'){
 & $sign sign /fd SHA256 /sha1 $cert.Thumbprint $standalone
 if($LASTEXITCODE){throw 'Standalone signing failed'}
}
foreach($path in @($installer.FullName,$standalone)){
 $actual=Get-AuthenticodeSignature -LiteralPath $path
 if($actual.SignerCertificate.Thumbprint -ne $cert.Thumbprint -or $actual.Status -eq 'HashMismatch'){throw "Signing check failed for $path"}
}
$signature=(Get-Content -Raw "$($installer.FullName).sig").Trim()
$feed=@{version=$version;platforms=@{'windows-x86_64'=@{signature=$signature;url="https://github.com/shivasync0/Mochi/releases/download/v$version/$($installer.Name)"}}}
[IO.File]::WriteAllText((Join-Path $out 'latest.json'),($feed|ConvertTo-Json -Depth 5))
cargo run --locked --quiet --manifest-path src-tauri/Cargo.toml --example verify_distribution -- $out
if($LASTEXITCODE){throw 'Update verification failed'}
Write-Host "Test installer signed by $($cert.Subject) at $($installer.FullName)"
