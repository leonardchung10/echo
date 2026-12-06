# Run: powershell -ExecutionPolicy Bypass -File .\deploy.ps1
# Asks for your Vercel token (not stored). Safe to re-run: it reuses the existing project and blob store.
$t = Read-Host "Paste Vercel token"
npm install
npx vercel@latest link --yes --project public-voice-demo --token $t
npx vercel@latest env pull .env.local --yes --token $t
$hasBlob = (Test-Path .env.local) -and (Select-String -Path .env.local -Pattern 'BLOB_READ_WRITE_TOKEN' -Quiet)
if (-not $hasBlob) { npx vercel@latest blob create-store public-voice-blobs --access public --token $t }
npx vercel@latest deploy --prod --yes --token $t
