namespace Marseilia.Application.Common.Ports;

/// <summary>
/// One transaction boundary per request. A handler calls <see cref="SaveChangesAsync"/>
/// once; it opens an explicit transaction only when two aggregates must move together.
/// </summary>
public interface IUnitOfWork
{
    Task<int> SaveChangesAsync(CancellationToken cancellationToken = default);

    Task<IUnitOfWorkTransaction> BeginTransactionAsync(CancellationToken cancellationToken = default);
}

public interface IUnitOfWorkTransaction : IAsyncDisposable
{
    Task CommitAsync(CancellationToken cancellationToken = default);

    Task RollbackAsync(CancellationToken cancellationToken = default);
}
