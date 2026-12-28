param([string]$Archive,[string]$Root,[string]$Prefix='', [switch]$Store)
$ErrorActionPreference='Stop'
$z=[IO.Compression.ZipFile]::OpenRead((Resolve-Path $Archive))
try {
 $files=Get-ChildItem $Root -Recurse -File | Where-Object { -not ($Store -and $_.Name -eq 'README.md') }
 $entries=@($z.Entries | Where-Object {$_.Name})
 if($entries.Count -ne $files.Count){throw '压缩包文件数量不符'}
 foreach($file in $files){
  $name=$Prefix+[IO.Path]::GetRelativePath((Resolve-Path $Root).Path,$file.FullName).Replace('\','/')
  $entry=$z.GetEntry($name)
  if(!$entry){throw "缺少 $name"}
  $stream=$entry.Open()
  try{$hash=(Get-FileHash -InputStream $stream -Algorithm SHA256).Hash}finally{$stream.Dispose()}
  if($hash -ne (Get-FileHash -LiteralPath $file.FullName).Hash){throw "内容不同 $name"}
 }
 Write-Output "$Archive 全部 $($files.Count) 个文件一致"
}finally{$z.Dispose()}
