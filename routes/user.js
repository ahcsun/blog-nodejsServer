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
  PositiveIdParamsValidator,
} = require("@validators/user");
const validate = require("@middlewares/validate");
const { UserService } = require("@service/user");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 注册
router.post("/register", validate(RegisterValidator), async (req, res) => {
  res.success(await UserService.register(req));
});

// 登录
router.post("/login", validate(UserLoginValidator), async (req, res) => {
  res.success(await UserService.login(req));
});

// 注销（前端删 token 即可，后端只确认）
router.post("/logout", auth.m(), async (req, res) => {
  res.success(await UserService.logout(req));
});

// 当前用户信息
router.get("/userInfo", auth.m(), async (req, res) => {
  res.success(await UserService.userInfo(req));
});

// 用户列表（需 user:read）
router.get("/list", auth.hasPermission("user:read"), validate(UserListValidator), async (req, res) => {
  res.success(await UserService.list(req));
});

// 用户详情（需 user:read）
router.get("/:id", auth.hasPermission("user:read"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await UserService.detail(req));
});

// 更新用户（需 user:update）
router.put("/:id", auth.hasPermission("user:update"), validate(UserUpdateValidator), async (req, res) => {
  res.success(await UserService.update(req));
});

// 删除用户（需 user:delete）
router.delete("/:id", auth.hasPermission("user:delete"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await UserService.destroy(req));
});

// 分配角色（需 access:assign）
router.put("/:id/roles", auth.hasPermission("access:assign"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await UserService.assignRoles(req));
});

module.exports = router;