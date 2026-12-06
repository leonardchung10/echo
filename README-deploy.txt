Extract this zip OVER your existing public-voice-demo folder (replace files), open PowerShell there and run:
  powershell -ExecutionPolicy Bypass -File .\deploy.ps1
It reuses the existing Vercel project and blob store, then redeploys to https://public-voice-demo.vercel.app
