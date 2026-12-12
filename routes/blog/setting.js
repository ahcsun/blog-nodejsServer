const router = require("express").Router();
const { SettingService } = require("@service/blog/setting");
const { Auth } = require("@middlewares/auth");
const auth = new Auth();

// 读取（公开）
router.get("/blog/setting/:group", async (req, res) => {
  res.success(await SettingService.getGroup(req.params.group));
});

// 保存（登录即可）
router.put("/blog/setting/:group", auth.hasPermission("site:setting"), async (req, res) => {
  res.success(await SettingService.saveGroup(req.params.group, req.body));
});

module.exports = router;