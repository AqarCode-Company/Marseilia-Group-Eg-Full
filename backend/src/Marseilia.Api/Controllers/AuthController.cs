using Marseilia.Api.Middleware;
using Marseilia.Application.Common;
using Marseilia.Application.Features.Auth;
using Marseilia.Application.Features.Auth.Login;
using Marseilia.Application.Features.Auth.Me;
using Marseilia.Application.Features.Auth.Register;
using Marseilia.Application.Features.Auth.Refresh;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Marseilia.Api.Controllers;

[ApiController]
[Route("api/v1/auth")]
public sealed class AuthController(
    IUseCaseHandler<LoginRequest, LoginResponse> login,
    IUseCaseHandler<RefreshRequest, RefreshResponse> refresh,
    IUseCaseHandler<GetMeQuery, AuthUserResponse> me,
    IUseCaseHandler<RegisterCustomerRequest, LoginResponse> register) : ControllerBase
{
    private const string RefreshCookie = "dre_rt";
    private const string RefreshPath = "/api/v1/auth";

    [HttpPost("login")]
    [EnableRateLimiting("auth-login")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(StatusCodes.Status423Locked)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult> Login([FromBody] LoginRequest request, CancellationToken cancellationToken)
    {
        var result = await login.HandleAsync(request, cancellationToken);
        if (!result.IsSuccess)
        {
            return this.ToProblem(result.Error);
        }

        SetRefreshCookie(result.Value.RefreshTokenRaw, result.Value.RefreshTokenExpiresAtUtc);

        return Ok(new
        {
            accessToken = result.Value.AccessToken,
            expiresIn = result.Value.ExpiresIn,
            user = result.Value.User,
        });
    }

    /// <summary>
    /// A visitor's own account. The request carries no role: the handler always attaches the
    /// Customer role, which holds no permission, so a site account can never reach staff data.
    /// </summary>
    [HttpPost("register")]
    [EnableRateLimiting("auth-login")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status409Conflict)]
    [ProducesResponseType(StatusCodes.Status422UnprocessableEntity)]
    [ProducesResponseType(StatusCodes.Status429TooManyRequests)]
    public async Task<ActionResult> Register([FromBody] RegisterCustomerRequest request, CancellationToken cancellationToken)
    {
        var result = await register.HandleAsync(request, cancellationToken);
        if (!result.IsSuccess)
        {
            return this.ToProblem(result.Error);
        }

        SetRefreshCookie(result.Value.RefreshTokenRaw, result.Value.RefreshTokenExpiresAtUtc);

        return Ok(new
        {
            accessToken = result.Value.AccessToken,
            expiresIn = result.Value.ExpiresIn,
            user = result.Value.User,
        });
    }

    [HttpPost("refresh")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult> Refresh(CancellationToken cancellationToken)
    {
        var raw = Request.Cookies[RefreshCookie];
        var result = await refresh.HandleAsync(new RefreshRequest(raw), cancellationToken);
        if (!result.IsSuccess)
        {
            Response.Cookies.Delete(RefreshCookie, new CookieOptions { Path = RefreshPath });
            return this.ToProblem(result.Error);
        }

        SetRefreshCookie(result.Value.RefreshTokenRaw, result.Value.RefreshTokenExpiresAtUtc);

        return Ok(new { accessToken = result.Value.AccessToken, expiresIn = result.Value.ExpiresIn });
    }

    [HttpPost("logout")]
    [ProducesResponseType(StatusCodes.Status204NoContent)]
    public IActionResult Logout()
    {
        Response.Cookies.Delete(RefreshCookie, new CookieOptions { Path = RefreshPath });
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    [ProducesResponseType(typeof(AuthUserResponse), StatusCodes.Status200OK)]
    [ProducesResponseType(StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<AuthUserResponse>> Me(CancellationToken cancellationToken)
    {
        var result = await me.HandleAsync(new GetMeQuery(), cancellationToken);
        return result.IsSuccess ? Ok(result.Value) : this.ToProblem(result.Error);
    }

    private void SetRefreshCookie(string rawToken, DateTimeOffset expiresAtUtc) =>
        Response.Cookies.Append(RefreshCookie, rawToken, new CookieOptions
        {
            HttpOnly = true,
            Secure = Request.IsHttps,
            SameSite = SameSiteMode.Strict,
            Path = RefreshPath,
            Expires = expiresAtUtc,
        });
}
