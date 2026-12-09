using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace Marseilia.Infrastructure.Persistence;

/// <summary>
/// Used only by `dotnet ef`. It never opens a connection: migrations are generated from
/// the model, and the database is updated by the migration bundle in the pipeline.
/// </summary>
public sealed class MarseiliaDbContextFactory : IDesignTimeDbContextFactory<MarseiliaDbContext>
{
    public MarseiliaDbContext CreateDbContext(string[] args)
    {
        var options = new DbContextOptionsBuilder<MarseiliaDbContext>()
            .UseSqlServer(
                "Server=(localdb)\\MSSQLLocalDB;Database=MarseiliaRealEstate;Trusted_Connection=True;",
                sql => sql.MigrationsAssembly(typeof(MarseiliaDbContext).Assembly.FullName))
            .Options;

        return new MarseiliaDbContext(options);
    }
}
