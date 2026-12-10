$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
dotnet run --project (Join-Path $root "backend/TaskMate.Web/TaskMate.Web.csproj") --launch-profile http
