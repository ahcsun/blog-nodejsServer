/**
 * @description 权限的路由 API 接口
 * @description Permission's routing API interface
 */
const router = require("express").Router();

const {
  CreatePermissionValidator,
  UpdatePermissionValidator,
  PositiveIdParamsValidator,
} = require("@validators/permission");
const { PermissionService } = require("@service/permission");
const validate = require("@middlewares/validate");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 权限树
router.get("/permission/tree", auth.hasAnyPermission(["access:role-manage", "access:permission-config"]), async (req, res) => {
  res.success(await PermissionService.tree());
});

// 新增权限
router.post("/permission", auth.hasPermission("access:permission-config"), validate(CreatePermissionValidator), async (req, res) => {
  res.success(await PermissionService.create(req));
});

// 删除权限（body 带 id，配合 TableUtilRef.deleteHandle）
router.delete("/permission/del", auth.hasPermission("access:permission-config"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await PermissionService.destroy(req));
});

// 编辑权限
router.put("/permission/:id", auth.hasPermission("access:permission-config"), validate(UpdatePermissionValidator), async (req, res) => {
  res.success(await PermissionService.update(req));
});

module.exports = router;