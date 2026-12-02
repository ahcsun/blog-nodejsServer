/**
 * @description 权限的路由 API 接口
 * @description Permission's routing API interface
 */
const router = require("express").Router();

const { PermissionService } = require("@service/permission");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 权限树（需 access:role-manage 或 access:permission-config）
router.get(
  "/permission/tree",
  auth.hasAnyPermission(["access:role-manage", "access:permission-config"]),
  async (req, res) => {
    res.success(await PermissionService.tree());
  }
);

module.exports = router;