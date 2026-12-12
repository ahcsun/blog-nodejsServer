/**
 * @description 角色的路由 API 接口
 * @description Role's routing API interface
 */
const router = require("express").Router();

const {
  PositiveIdParamsValidator,
  RoleCreateValidator,
  RoleUpdateValidator,
  RolePermissionsValidator,
} = require("@validators/role");
const validate = require("@middlewares/validate");
const { RoleService } = require("@service/role");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 角色树（登录即可查）
router.get("/role/tree", auth.hasAnyPermission(["access:role-manage","access:assign","user:read"]), async (req, res) => {
  res.success(await RoleService.tree());
});

// 新增角色
router.post("/role", auth.hasPermission("access:role-manage"), validate(RoleCreateValidator), async (req, res) => {
  res.success(await RoleService.create(req));
});

// 编辑角色
router.put("/role/:id", auth.hasPermission("access:role-manage"), validate(RoleUpdateValidator), async (req, res) => {
  res.success(await RoleService.update(req));
});

// 删除角色
router.delete("/role/:id", auth.hasPermission("access:role-manage"), validate(PositiveIdParamsValidator), async (req, res) => {
  res.success(await RoleService.destroy(req));
});

// 某角色的权限 code 列表
router.get("/role/:id/permissions",auth.hasPermission("access:role-manage"),validate(PositiveIdParamsValidator),async (req, res) => {
    res.success(await RoleService.permissions(req));
  }
);

// 保存角色权限
router.put( "/role/:id/permissions",auth.hasPermission("access:assign"),validate(RolePermissionsValidator),async (req, res) => {
    res.success(await RoleService.savePermissions(req));
  }
);

module.exports = router;