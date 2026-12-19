/**
 * @description 菜单的路由 API 接口
 * @author huangchang
 */
const router = require("express").Router();
const { MenuService } = require("@service/menu");
const { Auth } = require("@middlewares/auth");

const auth = new Auth();

// 获取当前登录用户的路由菜单（已按权限过滤）
router.get("/menu/getData", auth.m(), async (req, res) => {
  res.success(await MenuService.getMenu(req));
});

module.exports = router;