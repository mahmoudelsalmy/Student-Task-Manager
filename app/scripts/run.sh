#!/usr/bin/env sh
set -eu
root="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
dotnet run --project "$root/backend/TaskMate.Web/TaskMate.Web.csproj" --launch-profile http
