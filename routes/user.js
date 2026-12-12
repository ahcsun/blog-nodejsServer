/**
 * @description 用户的路由 API 接口
 * @description User's routing API interface
 * @author huangchang
 */
const router = require("express").Router();

const {
  RegisterValidator,
  UserLoginValidator,
  UserListValidator,
  UserUpdateValidator,
  UpdatePasswordValidator,
  UpdateProfileValidator,
  ForgotPasswordValidator,
  ResetPasswordValidator,
  PositiveIdParamsValidator,
} = require("@validators/user");
const validate = require("@middlewares/validate");
const { UserService } = require("@service/user");
const { SystemSettingService } = require("@service/system");

const { Auth } = require("@middlewares/auth");
const { verifyCaptcha } = require("@lib/captcha");
const { setAdminCookies, setUserCookies, clearAdminCookies, clearUserCookies, isAdminClientRequest } = require("@lib/auth-cookies");

const auth = new Auth();

// 用户注册：公开注册和管理端注册都强制验证码
router.post("/user/register", validate(RegisterValidator), async (req, res) => {
  const { captchaId, captchaCode } = req.body;
  if (!verifyCaptcha(captchaId, captchaCode)) {
    throw new global.errs.ParametersException("验证码错误或已过期");
  }
  const ttlSeconds = await SystemSettingService.getSessionTimeoutSeconds();
  const data = await UserService.register(req, ttlSeconds);
  // 当前项目没有原生 App；手机浏览器访问 Nuxt 与桌面浏览器使用同一套 HttpOnly Cookie
  setUserCookies(res, data.token, ttlSeconds * 1000);
  res.success({ success: "注册成功" });
});

// 图形验证码（管理端登录使用）
router.get("/user/captcha", async (req, res) => {
  res.success(await UserService.captcha());
});

// 用户登录：统一强制验证码
router.post("/user/login", validate(UserLoginValidator), async (req, res) => {
  const { captchaId, captchaCode } = req.body;
  if (!verifyCaptcha(captchaId, captchaCode)) {
    throw new global.errs.ParametersException("验证码错误或已过期");
  }

  // X-Admin-Client: 管理端 Web 标识，只有管理端写 admin_token Cookie；
  // 其他请求（包括手机浏览器访问 Nuxt）都写用户 auth_token Cookie。
  const isAdminClient = isAdminClientRequest(req);
  const ttlSeconds = await SystemSettingService.getSessionTimeoutSeconds();
  const data = await UserService.login(req, { requireAdmin: isAdminClient, expiresIn: ttlSeconds, });

  // 同一个登录接口，只决定写哪种 Cookie；用户信息统一由 /userInfo 获取
  if (isAdminClient) {
    setAdminCookies(res, data.token, ttlSeconds * 1000);
  } else {
    setUserCookies(res, data.token, ttlSeconds * 1000);
  }
  res.success({ success: "登录成功" });
});

// 忘记密码：生成 6 位验证码（无邮件服务时打印到后端控制台，开发环境同时返回 devCode）
router.post(
  "/user/forgot-password",
  validate(ForgotPasswordValidator),
  async (req, res) => {
    res.success(await UserService.forgotPassword(req));
  }
);

// 重置密码：邮箱 + 验证码 + 新密码
router.post(
  "/user/reset-password",
  validate(ResetPasswordValidator),
  async (req, res) => {
    res.success(await UserService.resetPassword(req));
  }
);

// 注销
router.post("/user/logout", auth.m(), async (req, res) => {
  // 两种会话独立注销，避免管理端退出把前台 auth_token 一起清掉
  if (isAdminClientRequest(req)) {
    clearAdminCookies(res);
  } else {
    clearUserCookies(res);
  }
  res.success({ success: "已注销" });
});

// 获取用户信息
router.get("/user/userInfo", auth.m(), async (req, res) => {
  res.success(await UserService.userInfo(req));
});

// 修改密码（放在 /user/:id 之前，避免 password 被当成 id 解析）
router.put("/user/password", auth.m(), validate(UpdatePasswordValidator), async (req, res) => {
  res.success(await UserService.updatePassword(req));
});

// 修改自己的资料（登录即可，不走 /user/:id 的管理员权限）
router.put("/user/profile", auth.m(), validate(UpdateProfileValidator), async (req, res) => {
  res.success(await UserService.updateProfile(req));
});

// 用户列表（需 user:read）
router.get("/user/list", auth.hasPermission("user:read"), validate(UserListValidator), async (req, res) => {
  res.success(await UserService.list(req));
});

// 创建用户（需 user:create）
router.post("/user/create", auth.hasPermission("user:create"), validate(RegisterValidator), async (req, res) => {
  await UserService.register(req);
  res.success({ success: "创建成功" });
});

// 删除用户（需 user:delete）
router.delete("/user/:id", auth.hasPermission("user:delete"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await UserService.destroy(req));
});

// 用户详情（需 user:read）
router.get("/user/:id", auth.hasPermission("user:read"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await UserService.detail(req));
});

// 更新用户（需 user:update）
router.put("/user/:id", auth.hasPermission("user:update"), validate(UserUpdateValidator), async (req, res) => {
  res.success(await UserService.update(req));
});

// 分配角色（需 access:assign）
router.put("/user/:id/roles", auth.hasPermission("access:assign"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await UserService.assignRoles(req));
});

module.exports = router;