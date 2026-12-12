const path = require("path");
const express = require("express");
const cookieParser = require("cookie-parser");

const app = express();
const initManager = require("@core/init");
const rateLimit = require("@lib/express-rate-limit");
const config = require("@config/index.js");
const { prefix } = config.api;
const { chalkSUCCESS } = require("@lib/chalkTip.js");

app.set('trust proxy', 1);
app.disable('x-powered-by');

// 基础安全响应头（项目没接 helmet，先补最关键的几个）
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // 带登录态的响应不能进共享缓存，避免用户信息串号
  if (req.headers.authorization || req.headers.cookie) {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Vary', 'Cookie, Authorization');
  }
  next();
});

// 文章正文可能较长，默认 100kb 容易 413
app.use(cookieParser());
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// 接口调用频率限制（Rate-Limiting）
// Rate limiter middleware for express.
// https://github.com/koajs/ratelimit
// 创建限制规则
app.use(rateLimit({
  windowMs: 1 * 60 * 1000, // 1分钟
  max: 200, // 每个 IP 每分钟最多 200 次（SSR 一次页面会请求多个接口，50 太低）
  message: 'Sometimes You Just Have to Slow Down.',
  standardHeaders: true, // 返回速率限制信息在 `RateLimit-*` headers中
  legacyHeaders: false, // 禁用 `X-RateLimit-*` headers
  skip: (req) => {
    // 非 API 路径永远不限流
    if (!req.path.startsWith(prefix)) return true;
    // 开发环境 API 不限流，避免本地 SSR/调试被 429 打断
    if (process.env.NODE_ENV !== "prod") return true;
    // 生产环境：只有带正确内部 token 的 SSR 请求才跳过限流，客户端伪造无效
    return req.headers["x-internal-token"] === config.security.internalToken;
  },
  handler: (req, res, next) => {
    // 这里可以添加之前onLimitReached的逻辑
    console.log(`用户 ${req.ip} 已达到速率限制，重试时间${Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000)}（秒）`);
    // 原有的handler逻辑
    res.status(429).json({
      error: `Request from ${req.ip} exceeded rate limit`,
      retryAfter: `重试时间${Math.ceil((req.rateLimit.resetTime - Date.now()) / 1000)}（秒）`, // 返回重试时间（秒）
    });
  }
}));

// 映射public目录中的静态资源
app.use(express.static(path.resolve(__dirname, "./public")));

// 操作日志：只记录写请求，失败不影响业务
app.use(require("@middlewares/operation-log"));

// 映射public目录中文件上传的静态资源
// app.use("/upload", express.static(path.resolve(__dirname, "./public/upload")));

//初始化程序配置
initManager.initCore(app);

app.listen(process.env.NODE_APP_PORT, () => {
  // process nextTick
  chalkSUCCESS(`express is listening in http://localhost:${process.env.NODE_APP_PORT}`);
});

module.exports = app;
