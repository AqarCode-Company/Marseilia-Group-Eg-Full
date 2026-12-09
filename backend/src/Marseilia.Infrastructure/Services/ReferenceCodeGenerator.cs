using System.Data;
using System.Globalization;
using Marseilia.Application.Common.Ports;
using Marseilia.Domain.Auditing;
using Marseilia.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Marseilia.Infrastructure.Services;

/// <summary>
/// Hands out public codes from NumberSequences inside a transaction. A sequence would
/// be faster, but a rolled-back insert would leave a gap that looks like a deleted
/// record to a customer holding a printed flyer.
/// </summary>
public sealed class ReferenceCodeGenerator(MarseiliaDbContext db, IClock clock) : IReferenceCodeGenerator
{
    public Task<string> NextPropertyReferenceAsync(CancellationToken cancellationToken) =>
        NextAsync(NumberSequence.Names.PropertyReference, value => $"DL-{value}", cancellationToken);

    public Task<string> NextInquiryReferenceAsync(CancellationToken cancellationToken) =>
        NextAsync(
            NumberSequence.Names.InquiryReference,
            value => $"INQ-{clock.UtcNow.Year}-{value.ToString("D6", CultureInfo.InvariantCulture)}",
            cancellationToken);

    private async Task<string> NextAsync(string name, Func<int, string> format, CancellationToken cancellationToken)
    {
        var connection = db.Database.GetDbConnection();
        var shouldClose = connection.State != ConnectionState.Open;

        if (shouldClose)
        {
            await connection.OpenAsync(cancellationToken);
        }

        try
        {
            await using var command = connection.CreateCommand();
            command.Transaction = db.Database.CurrentTransaction?.GetDbTransaction();
            command.CommandText =
                "UPDATE dbo.NumberSequences SET NextValue = NextValue + 1 OUTPUT deleted.NextValue WHERE Name = @name";
            var parameter = command.CreateParameter();
            parameter.ParameterName = "@name";
            parameter.Value = name;
            command.Parameters.Add(parameter);

            var result = await command.ExecuteScalarAsync(cancellationToken);
            if (result is null or DBNull)
            {
                throw new InvalidOperationException($"The number sequence '{name}' is missing.");
            }

            return format(Convert.ToInt32(result, CultureInfo.InvariantCulture));
        }
        finally
        {
            if (shouldClose)
            {
                await connection.CloseAsync();
            }
        }
    }
}
