& {
  $ErrorActionPreference = 'Stop'
  $klasor = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'YamaVakti-imza'
  $dosya = Join-Path $klasor 'yukleme.p12'
  if (Test-Path $dosya) { Write-Host "Anahtar zaten var: $dosya" -ForegroundColor Yellow; return }
  $p1 = Read-Host 'Parola belirle (en az 12 karakter; yalniz Ingilizce harf ve rakam)' -AsSecureString
  $p2 = Read-Host 'Parolayi yeniden yaz' -AsSecureString
  $a = [Net.NetworkCredential]::new('', $p1).Password
  $b = [Net.NetworkCredential]::new('', $p2).Password
  if ($a -cne $b) { Write-Host 'Iki parola ayni degil. Bastan dene.' -ForegroundColor Red; return }
  if ($a -notmatch '^[A-Za-z0-9]{12,}$') { Write-Host 'Parola en az 12 karakter olmali; yalniz Ingilizce harf ve rakam kullan.' -ForegroundColor Red; return }
  New-Item -ItemType Directory -Force $klasor | Out-Null
  $s = New-SelfSignedCertificate -Type Custom -Subject 'CN=Yama Vakti, O=Mustafa AKALIN, C=TR' -KeyAlgorithm RSA -KeyLength 4096 -HashAlgorithm SHA256 -KeyUsage DigitalSignature -KeyExportPolicy Exportable -NotAfter (Get-Date).AddYears(30) -CertStoreLocation 'Cert:\CurrentUser\My'
  try { Export-PfxCertificate -Cert $s -FilePath $dosya -Password $p1 -ChainOption EndEntityCertOnly | Out-Null }
  finally { Remove-Item "Cert:\CurrentUser\My\$($s.Thumbprint)" -DeleteKey }
  Set-Clipboard ([Convert]::ToBase64String([IO.File]::ReadAllBytes($dosya)))
  Write-Host "Tamam. Dosya: $dosya" -ForegroundColor Green
  Write-Host 'Anahtar metni panoya kopyalandi. Simdi GitHub sayfasina yapistir.' -ForegroundColor Green
}
