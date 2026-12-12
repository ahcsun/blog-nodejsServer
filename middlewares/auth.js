// middlewares/auth.js
// 同一路由挂多个 hasPermission 时，req.auth 被重置，重复查库
const jwt = require("jsonwebtoken");
const { User } = require("@models/user");
const { Role } = require("@models/role");
const { Permission } = require("@models/permission");
const { isAdminClientRequest } = require("@lib/auth-cookies");

class Auth {
  // 从 Authorization 头提取 token，兼容 Bearer 与旧 Basic
  _extractToken(req) {
    const auth = req.headers["authorization"] || "";
    // 优先 Bearer
    let m = auth.match(/^Bearer\s+(.+)$/i);
    if (m) return { token: m[1].trim(), scheme: "bearer" };
    // 兼容旧 Basic: base64("jwt:")
    m = auth.match(/^Basic\s+(.+)$/i);
    if (m) {
      try {
        const decoded = Buffer.from(m[1], "base64").toString("utf8");
        const token = decoded.replace(/:$/, "");
        if (token) return { token, scheme: "basic" };
      } catch (e) {
        /* ignore */
      }
    }
    // 管理端 HttpOnly Cookie（推荐）
    // cookie-parser 已解析到 req.cookies
    const cookieMap = req.cookies || {};
    // 显式管理端请求只认 admin_token，不能回退到前台 auth_token
    if (isAdminClientRequest(req)) {
      if (cookieMap.admin_token) {
        return { token: cookieMap.admin_token, scheme: "admin-cookie", cookies: cookieMap };
      }
      return null;
    }
    // 前台 Nuxt/普通 Web 的 HttpOnly 登录 Cookie
    if (cookieMap.auth_token) {
      return { token: cookieMap.auth_token, scheme: "user-cookie", cookies: cookieMap };
    }
    // 兼容旧 cookie
    if (cookieMap.token) {
      return { token: cookieMap.token, scheme: "cookie" };
    }
    return null;
  }

  // 验证 token，返回 { uid }
  _verifyToken(req) {
    const extracted = this._extractToken(req);
    if (!extracted || !extracted.token) {
      throw new global.errs.AuthFailed("需要携带token值");
    }
    let decode;
    try {
      decode = jwt.verify(extracted.token, global.config.security.secretKey);
    } catch (error) {
      const errMsg = error.name === "TokenExpiredError" ? "token已过期" : "无效的token";
      throw new global.errs.AuthFailed(errMsg);
    }

    // Cookie 认证必须带 CSRF 双提交 token；Bearer 认证不需要
    const safeMethods = ["GET", "HEAD", "OPTIONS"];
    const csrfCookieByScheme = {
      "admin-cookie": "admin_csrf",
      "user-cookie": "auth_csrf",
    };
    if (csrfCookieByScheme[extracted.scheme] && !safeMethods.includes(req.method.toUpperCase())) {
      const cookieToken = extracted.cookies?.[csrfCookieByScheme[extracted.scheme]];
      const headerToken = req.headers["x-csrf-token"];
      if (!cookieToken || headerToken !== cookieToken) {
        throw new global.errs.Forbidden("CSRF 校验失败，请刷新页面后重试");
      }
    }
    return decode;
  }

  // 校验账号存在且状态正常
  async _ensureActiveUser(uid) {
    const user = await User.findByPk(uid, { attributes: ["id", "status"] });
    if (!user) {
      throw new global.errs.AuthFailed("用户不存在");
    }
    if (Number(user.status) !== 1) {
      throw new global.errs.Forbidden("账号已被禁用，请联系管理员");
    }
    return user;
  }

  // 查用户角色和权限，缓存在 req.auth 上，同一请求只查一次
  async _loadUserRolesAndPermissions(req) {
    if (req.auth.roles && req.auth.permissions) return;

    const user = await User.findByPk(req.auth.uid, {
      include: [
        {
          model: Role,
          as: "roles",
          attributes: ["id", "code", "name"],
          through: { attributes: [] },
          include: [
            {
              model: Permission,
              as: "permissions",
              attributes: ["code"],
              through: { attributes: [] },
            },
          ],
        },
      ],
    });

    if (!user) {
      throw new global.errs.AuthFailed("用户不存在");
    }
    if (Number(user.status) !== 1) {
      throw new global.errs.Forbidden("账号已被禁用，请联系管理员");
    }

    const roles = new Set();
    const permissions = new Set();
    for (const role of user.roles || []) {
      roles.add(role.code);
      for (const perm of role.permissions || []) {
        permissions.add(perm.code);
      }
    }
    req.auth.roles = roles;
    req.auth.permissions = permissions;
  }

  // 可选登录：有 token 就解析，没有/无效也放行，用于“登录后多返回一个 liked 字段”的公开接口
  optional() {
    return async (req, res, next) => {
      const extracted = this._extractToken(req);
      if (!extracted || !extracted.token) return next();

      try {
        const decode = jwt.verify(extracted.token, global.config.security.secretKey);
        const user = await this._ensureActiveUser(decode.uid);
        req.auth = { uid: user.id };
      } catch {
        // token 过期/无效/账号禁用时仍然按游客处理，不阻断公开接口
      }
      next();
    };
  }

  // 只验证登录
  m() {
    return async (req, res, next) => {
      const decode = this._verifyToken(req);
      req.auth = { uid: decode.uid };
      await this._ensureActiveUser(req.auth.uid);
      next();
    };
  }

  // 验证拥有某个角色
  hasRole(code) {
    return async (req, res, next) => {
      const decode = this._verifyToken(req);
      req.auth = { uid: decode.uid };
      await this._loadUserRolesAndPermissions(req);
      if (!req.auth.roles.has(code)) {
        throw new global.errs.Forbidden("权限不足");
      }
      next();
    };
  }

  // 验证拥有某个权限
  hasPermission(code) {
    return async (req, res, next) => {
      const decode = this._verifyToken(req);
      req.auth = { uid: decode.uid };
      await this._loadUserRolesAndPermissions(req);
      if (!req.auth.permissions.has(code)) {
        throw new global.errs.Forbidden("权限不足");
      }
      next();
    };
  }

  // 验证拥有任意一个权限
  hasAnyPermission(codes) {
    return async (req, res, next) => {
      const decode = this._verifyToken(req);
      req.auth = { uid: decode.uid };
      await this._loadUserRolesAndPermissions(req);
      const ok = codes.some((code) => req.auth.permissions.has(code));
      if (!ok) {
        throw new global.errs.Forbidden("权限不足");
      }
      next();
    };
  }
}

module.exports = { Auth };