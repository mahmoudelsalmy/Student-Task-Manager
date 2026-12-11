using Xunit;

// Integration tests start isolated SQLite-backed application hosts. Running
// those host startups concurrently can race while SQLite configures WAL mode.
[assembly: CollectionBehavior(DisableTestParallelization = true)]
