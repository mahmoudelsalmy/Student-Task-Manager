using System.Net;
using System.Net.Mail;

namespace TaskMate.Api.Services;

public interface IEmailSender
{
    Task SendAsync(string recipient, string subject, string body, CancellationToken cancellationToken);
}

public sealed class SmtpEmailSender(IConfiguration configuration) : IEmailSender
{
    public async Task SendAsync(
        string recipient,
        string subject,
        string body,
        CancellationToken cancellationToken)
    {
        var host = configuration["Email:Smtp:Host"] ?? "smtp.gmail.com";
        var port = configuration.GetValue<int?>("Email:Smtp:Port") ?? 587;
        var username = configuration["Email:Smtp:Username"];
        var password = configuration["Email:Smtp:Password"];
        var from = configuration["Email:From"] ?? username;

        if (string.IsNullOrWhiteSpace(username) ||
            string.IsNullOrWhiteSpace(password) ||
            string.IsNullOrWhiteSpace(from))
        {
            throw new InvalidOperationException(
                "Email is enabled but Email:Smtp:Username, Email:Smtp:Password, or Email:From is missing.");
        }

        using var message = new MailMessage(from, recipient, subject, body)
        {
            IsBodyHtml = false
        };
        using var client = new SmtpClient(host, port)
        {
            EnableSsl = true,
            Credentials = new NetworkCredential(username, password),
            DeliveryMethod = SmtpDeliveryMethod.Network
        };

        await client.SendMailAsync(message, cancellationToken);
    }
}
