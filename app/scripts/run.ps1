$ErrorActionPreference = "Stop"
$root = Resolve-Path (Join-Path $PSScriptRoot "..")
dotnet run --project (Join-Path $root "src/TaskMate.Web/TaskMate.Web.csproj") --launch-profile http
