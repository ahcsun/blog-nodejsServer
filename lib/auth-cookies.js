const crypto = require("crypto");

const isProd = () => process.env.NODE_ENV === "prod";
const baseOptions = () => ({ sameSite: "lax", secure: isProd(), path: "/" });

// 管理端请求标记：只表示“请求来自管理端”，不是登录凭证；值固定为 1
const ADMIN_CLIENT_VALUE = "1";
const isAdminClientRequest = (req) => req.headers["x-admin-client"] === ADMIN_CLIENT_VALUE;

// 登录 Cookie 与 JWT 共用系统设置的 session_timeout
const defaultAuthTtl = () =>
  (Number(global.config?.security?.expiresIn) || 60 * 60) * 1000;

// CSRF 不是凭证；至少保留 7 天，仅作为是否请求 /userInfo 的提示
const CSRF_TTL = 60 * 60 * 24 * 7 * 1000;
const resolveAuthTtl = (ttl) => Number(ttl) > 0 ? Number(ttl) : defaultAuthTtl();
const resolveCsrfTtl = (ttl) => Math.max(resolveAuthTtl(ttl), CSRF_TTL);

// 管理端 Web：HttpOnly JWT + 可读登录标记 + CSRF 双提交
function setAdminCookies(res, token, ttl) {
  const maxAge = resolveAuthTtl(ttl);
  res.cookie("admin_token", token, { ...baseOptions(), httpOnly: true, maxAge });
  res.cookie("admin_csrf", crypto.randomBytes(24).toString("hex"), {
    ...baseOptions(),
    httpOnly: false,
    maxAge: resolveCsrfTtl(ttl),
  });
}

// 前台 Nuxt/Web：HttpOnly JWT + 登录标记 + CSRF 双提交
function setUserCookies(res, token, ttl) {
  const maxAge = resolveAuthTtl(ttl);
  res.cookie("auth_token", token, { ...baseOptions(), httpOnly: true, maxAge });
  res.cookie("auth_csrf", crypto.randomBytes(24).toString("hex"), {
    ...baseOptions(),
    httpOnly: false,
    maxAge: resolveCsrfTtl(ttl),
  });
}

function clearAdminCookies(res) {
  ["admin_token", "admin_csrf"].forEach((name) =>
    res.clearCookie(name, { path: "/" })
  );
}

function clearUserCookies(res) {
  ["auth_token", "auth_csrf"].forEach((name) =>
    res.clearCookie(name, { path: "/" })
  );
}

module.exports = { setAdminCookies, setUserCookies, clearAdminCookies, clearUserCookies, isAdminClientRequest };
