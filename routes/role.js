/**
 * @description 角色的路由 API 接口
 * @description Role's routing API interface
 */
const router = require("express").Router();

const { PositiveIdParamsValidator } = require("@validators/role");
const validate = require("@middlewares/validate");
const { RoleService } = require("@service/role");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 角色树（登录即可查，给用户编辑弹窗拉角色用）
router.get("/tree", auth.m(), async (req, res) => {
  res.success(await RoleService.tree());
});

// 某角色的权限 code 列表（需 access:role-manage）
router.get(
  "/:id/permissions",
  auth.hasPermission("access:role-manage"),
  validate(PositiveIdParamsValidator),
  async (req, res) => {
    res.success(await RoleService.permissions(req));
  }
);

module.exports = router;