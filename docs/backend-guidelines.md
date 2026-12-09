# Backend guidelines

## Layer responsibilities

| Layer | Owns | Does not |
| --- | --- | --- |
| Domain | Entities, value objects, invariants, domain errors | Touch EF Core, HTTP or configuration |
| Application | One handler per use case, validators, ports, response records | Know about SQL, controllers or `DbContext` |
| Infrastructure | EF Core configurations, repositories, migrations, storage, jobs | Contain business rules |
| Api | Controllers, auth policies, middleware, the composition root | Contain queries or rules |

`Marseilia.ArchitectureTests` fails the build if a reference points the wrong way.

## A use case

One folder per feature under `Features/`, one folder per use case inside it. A handler implements
`IUseCaseHandler<TRequest, TResponse>` and returns the response record defined beside it.

```text
Features/Properties/ArchiveProperty/
  ArchivePropertyCommand.cs
  ArchivePropertyHandler.cs
  ArchivePropertyValidator.cs
```

- A command changes state and returns the smallest thing the caller needs.
- A query reads through a port and returns a record shaped for its caller.
- A handler does not catch what it cannot handle; the middleware turns a domain error into a
  problem detail.

## Validation and errors

- Validate at the edge of the use case, with a validator, before touching state.
- A rule that protects an invariant lives in the entity, not in the validator. The validator gives
  a good message; the entity gives the guarantee.
- Errors are RFC 7807 problem details with an Arabic message for anything the UI shows.
- Never return a stack trace or an internal identifier in a response.

## Persistence

- One `DbContext`, one configuration class per entity, column types and indexes stated explicitly.
- A change to an entity is a migration plus the matching edit in `sql/`.
- Reference codes and phone numbers are text, so a leading zero survives.
- Every write path writes an `AuditLog` row: who, what, when.

## Authorization

- Policies, not `if (user.IsInRole(...))` in a handler.
- A controller action states its policy; the policy is the single place the rule lives.
- The dashboard hides what a person cannot use, and the API enforces it regardless.

## Tests

- A new invariant gets a domain test.
- A new handler gets an application test against fakes.
- A new endpoint gets an integration test if it has behaviour beyond mapping.
