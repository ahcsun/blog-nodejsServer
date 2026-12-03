// middlewares/auth.js
// 同一路由挂多个 hasPermission 时，req.auth 被重置，重复查库
const jwt = require("jsonwebtoken");
const { User } = require("@models/user");
const { Role } = require("@models/role");
const { Permission } = require("@models/permission");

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
    // 兜底：也读一下 cookie（迁移期）
    if (req.cookies && req.cookies.token) {
      return { token: req.cookies.token, scheme: "cookie" };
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
    return decode;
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

  // 只验证登录
  m() {
    return async (req, res, next) => {
      const decode = this._verifyToken(req);
      req.auth = { uid: decode.uid };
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