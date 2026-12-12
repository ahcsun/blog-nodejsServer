/**
 * @description 权限的路由 API 接口
 * 权限 code 与后端中间件强绑定，因此权限目录只读；
 * 新增/修改/删除权限应由代码变更完成，不能通过后台随意操作。
 */
const router = require("express").Router();

// const {
//   CreatePermissionValidator,
//   UpdatePermissionValidator,
//   PositiveIdParamsValidator,
// } = require("@validators/permission");
// const validate = require("@middlewares/validate");
const { PermissionService } = require("@service/permission");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 权限树（只读）
router.get(
  "/permission/tree",
  auth.hasAnyPermission(["access:role-manage", "access:permission-config"]),
  async (req, res) => {
    res.success(await PermissionService.tree());
  }
);

// 新增权限
// router.post("/permission", auth.hasPermission("access:permission-config"), validate(CreatePermissionValidator), async (req, res) => {
//   res.success(await PermissionService.create(req));
// });

// 删除权限
// router.delete("/permission/:id", auth.hasPermission("access:permission-config"), validate(PositiveIdParamsValidator), async (req, res) => {
//   res.success(await PermissionService.destroy(req));
// });

// 编辑权限
// router.put("/permission/:id", auth.hasPermission("access:permission-config"), validate(UpdatePermissionValidator), async (req, res) => {
//   res.success(await PermissionService.update(req));
// });

module.exports = router;