const router = require("express").Router();
const { DashboardService } = require("@service/blog/dashboard");
const { Auth } = require("@middlewares/auth");
const auth = new Auth();

router.get("/dashboard/stats", auth.hasPermission("content:read"), async (req, res) => {
  res.success(await DashboardService.stats());
});

module.exports = router;