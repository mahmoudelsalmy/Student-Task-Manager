using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using TaskMate.Infrastructure.Data;

#nullable disable

namespace TaskMate.Infrastructure.Data.Migrations;

[DbContext(typeof(TaskMateDbContext))]
[Migration("20261214210000_AddNotificationsAndReminders")]
public sealed class AddNotificationsAndReminders : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "NotificationPreferences",
            columns: table => new
            {
                UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                TaskRemindersEnabled = table.Column<bool>(type: "INTEGER", nullable: false),
                ExamRemindersEnabled = table.Column<bool>(type: "INTEGER", nullable: false),
                UpdatedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_NotificationPreferences", item => item.UserId);
                table.ForeignKey("FK_NotificationPreferences_Users_UserId", item => item.UserId, "Users", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Reminders",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "TEXT", nullable: false),
                UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                SourceType = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                SourceId = table.Column<Guid>(type: "TEXT", nullable: false),
                Kind = table.Column<string>(type: "TEXT", maxLength: 32, nullable: false),
                TargetAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false),
                ScheduledAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false),
                IdempotencyKey = table.Column<string>(type: "TEXT", maxLength: 180, nullable: false),
                Status = table.Column<string>(type: "TEXT", maxLength: 16, nullable: false),
                CreatedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false),
                ProcessedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Reminders", item => item.Id);
                table.ForeignKey("FK_Reminders_Users_UserId", item => item.UserId, "Users", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "Notifications",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "TEXT", nullable: false),
                UserId = table.Column<Guid>(type: "TEXT", nullable: false),
                ReminderId = table.Column<Guid>(type: "TEXT", nullable: false),
                Title = table.Column<string>(type: "TEXT", maxLength: 120, nullable: false),
                Message = table.Column<string>(type: "TEXT", maxLength: 500, nullable: false),
                LinkUrl = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                CreatedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false),
                ReadAtUtc = table.Column<DateTime>(type: "TEXT", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_Notifications", item => item.Id);
                table.ForeignKey("FK_Notifications_Users_UserId", item => item.UserId, "Users", "Id", onDelete: ReferentialAction.Cascade);
                table.ForeignKey("FK_Notifications_Reminders_ReminderId", item => item.ReminderId, "Reminders", "Id", onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex("IX_Reminders_IdempotencyKey", "Reminders", "IdempotencyKey", unique: true);
        migrationBuilder.CreateIndex("IX_Reminders_Status_ScheduledAtUtc", "Reminders", new[] { "Status", "ScheduledAtUtc" });
        migrationBuilder.CreateIndex("IX_Reminders_UserId_Status", "Reminders", new[] { "UserId", "Status" });
        migrationBuilder.CreateIndex("IX_Notifications_ReminderId", "Notifications", "ReminderId", unique: true);
        migrationBuilder.CreateIndex("IX_Notifications_UserId_CreatedAtUtc", "Notifications", new[] { "UserId", "CreatedAtUtc" });
        migrationBuilder.CreateIndex("IX_Notifications_UserId_ReadAtUtc", "Notifications", new[] { "UserId", "ReadAtUtc" });
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable("Notifications");
        migrationBuilder.DropTable("Reminders");
        migrationBuilder.DropTable("NotificationPreferences");
    }
}
