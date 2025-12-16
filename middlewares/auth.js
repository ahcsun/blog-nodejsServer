const basicAuth = require('basic-auth');
const jwt = require('jsonwebtoken');

class Auth {
  constructor() {
    this.USER = 8; //普通用户
    this.ADMIN = 16; //管理员用户
    this.SUPER_ADMIN = 32; //超级管理员
    this.level = 1; //默认权限等级
  }

  m(level) {
    // token 检测
    // token 开发者 传递令牌
    // token body header
    // HTTP 规定 身份验证机制 HttpBasicAuth
    this.level = level;
    return async (req, res, next) => {
      const tokenToken = basicAuth(req);
      let errMsg = "无效的token";

      // 无带token
      if (!tokenToken || !tokenToken.name) {
        errMsg = "需要携带token值";
        throw new global.errs.AuthFailed(errMsg);
      };

      try {
        var decode = jwt.verify(tokenToken.name, global.config.security.secretKey);
      } catch (error) {
        // token 不合法 过期
        if (error.name === 'TokenExpiredError') {
          errMsg = "token已过期";
        }
        throw new global.errs.AuthFailed(errMsg);
      };
      
      if (decode.scope < this.level) {
        errMsg = "权限不足"
        throw new global.errs.Forbidden(errMsg);
      }
      req.auth = {
        uid: decode.uid,
        scope: decode.scope
      };
      
      next();
    };
  };

};

module.exports = {
  Auth
};
