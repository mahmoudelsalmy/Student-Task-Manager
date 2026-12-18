# Fresh-checkout Local Setup Rehearsal

**Status: NOT PERFORMED — replace only after a team member completes the rehearsal.**

- Date/time:
- Team member:
- Repository URL:
- Commit SHA tested:
- Operating system/version:
- .NET SDK output (`dotnet --info`):
- Node.js/npm versions (if running browser tests):
- Fresh checkout path:

## Exact commands and observations

| Step | Command/action | Expected result | Actual result | PASS/FAIL/BLOCKED |
|---|---|---|---|---|
| Clone | `git clone ...` | Fresh working tree | | |
| Restore | `dotnet restore app/TaskMate.slnx` | Restore succeeds | | |
| Run | `dotnet run --project app/backend/TaskMate.Web/TaskMate.Web.csproj` | App starts and prints URL | | |
| Health | Open `/api/health` | `200 OK` and status ok | | |
| UI | Open printed root URL | SPA loads | | |
| Tests | `dotnet test app/TaskMate.slnx --configuration Release` | All tests pass | | |

- Browser and version:
- Screenshots/log artifact paths:
- Errors and resolution:
- Reviewer/sign-off:

Do not paste secrets, tokens, cookies, or real student data.
