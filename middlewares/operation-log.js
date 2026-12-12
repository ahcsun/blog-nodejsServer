const { OperationLogService } = require("@service/system");

// 只记录写操作，GET 不写日志，避免日志表膨胀
const SKIP_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const SKIP_PATHS = [
  "/api/v1/system/logs",
];

module.exports = function operationLog(req, res, next) {
  const started = Date.now();
  const path = (req.originalUrl || req.url || "").split("?")[0];

  if (SKIP_METHODS.has(req.method) || SKIP_PATHS.some((p) => path.startsWith(p))) {
    return next();
  }

  res.on("finish", () => {
    if (!path.startsWith("/api/v1")) return;
    OperationLogService.create({
      user_id: req.auth?.uid || null,
      username: req.auth?.username || null,
      method: req.method,
      path,
      status: res.statusCode,
      duration_ms: Date.now() - started,
      ip: req.ip || req.socket?.remoteAddress || "",
      user_agent: String(req.headers["user-agent"] || "").slice(0, 255),
    });
  });

  next();
};
