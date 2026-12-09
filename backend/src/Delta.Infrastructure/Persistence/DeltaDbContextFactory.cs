using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Delta.Infrastructure.Persistence;

/// <summary>
/// Used only by `dotnet ef`. It never opens a connection: migrations are generated from
/// the model, and the database is updated by the migration bundle in the pipeline.
/// </summary>
public sealed class DeltaDbContextFactory : IDesignTimeDbContextFactory<DeltaDbContext>
{
    public DeltaDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<DeltaDbContext>()
            .UseSqlServer(
                "Server=(localdb)\\MSSQLLocalDB;Database=DeltaRealEstate;Trusted_Connection=True;",
                sql => sql.MigrationsAssembly(typeof(DeltaDbContext).Assembly.FullName))
            .Options;

        return new DeltaDbContext(options);
    }
}
