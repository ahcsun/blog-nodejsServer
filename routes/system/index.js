const router = require("express").Router();
const { Auth } = require("@middlewares/auth");
const {
  SystemSettingService,
  OperationLogService,
  SystemMonitorService,
} = require("@service/system");

const auth = new Auth();

// 系统设置（框架级，不与博客站点设置混用）
router.get(
  "/system/settings",
  auth.hasPermission("system:settings"),
  async (req, res) => {
    res.success(await SystemSettingService.getSettings());
  }
);

router.put(
  "/system/settings",
  auth.hasPermission("system:settings"),
  async (req, res) => {
    res.success(await SystemSettingService.saveSettings(req.body));
  }
);

// 操作日志
router.get(
  "/system/logs",
  auth.hasPermission("system:logs"),
  async (req, res) => {
    res.success(await OperationLogService.list(req.query));
  }
);

router.delete(
  "/system/logs",
  auth.hasPermission("system:logs"),
  async (req, res) => {
    res.success(await OperationLogService.clear());
  }
);

// 系统监控
router.get(
  "/system/monitor",
  auth.hasPermission("system:monitor"),
  async (req, res) => {
    res.success(await SystemMonitorService.get());
  }
);

module.exports = router;
