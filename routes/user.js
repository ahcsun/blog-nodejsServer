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
  PositiveIdParamsValidator,
} = require("@validators/user");
const validate = require("@middlewares/validate");
const { UserService } = require("@service/user");

const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 用户注册
router.post("/user/register", validate(RegisterValidator), async (req, res) => {
  res.success(await UserService.register(req));
});

// 用户登录
router.post("/user/login", validate(UserLoginValidator), async (req, res) => {
  res.success(await UserService.login(req));
});

// 注销
router.post("/user/logout", auth.m(), async (req, res) => {
  res.success(await UserService.logout(req));
});

// 获取用户信息
router.get("/user/userInfo", auth.m(), async (req, res) => {
  res.success(await UserService.userInfo(req));
});

// 修改密码（放在 /user/:id 之前，避免 password 被当成 id 解析）
router.put("/user/password", auth.m(), validate(UpdatePasswordValidator), async (req, res) => {
  res.success(await UserService.updatePassword(req));
});

// 用户列表（需 user:read）
router.get("/user/list", auth.hasPermission("user:read"), validate(UserListValidator), async (req, res) => {
  res.success(await UserService.list(req));
});

// 创建用户（需 user:create）
router.post("/user/create", auth.hasPermission("user:create"), validate(RegisterValidator), async (req, res) => {
  res.success(await UserService.register(req));
});

// 删除用户（需 user:delete）
router.delete("/user/del", auth.hasPermission("user:delete"), validate(PositiveIdParamsValidator), async (req, res) => {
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