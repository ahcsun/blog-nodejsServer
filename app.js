const path = require("path");
const express = require("express");

const app = express();
const initManager = require("@core/init");
const rateLimit = require("@lib/express-rate-limit");
const { prefix } = require("@config/index.js").api;
const { chalkSUCCESS } = require("@lib/chalkTip.js");

app.set('trust proxy', 1);

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

// 接口调用频率限制（Rate-Limiting）
// Rate limiter middleware for express.
// https://github.com/koajs/ratelimit
// 创建限制规则
app.use(rateLimit({
  windowMs: 1 * 60 * 1000, // 1分钟
  max: 50, // 限制每个IP在1分钟内最多20次请求
  message: 'Sometimes You Just Have to Slow Down.',
  standardHeaders: true, // 返回速率限制信息在 `RateLimit-*` headers中
  legacyHeaders: false, // 禁用 `X-RateLimit-*` headers
  skip: (req) => {
    // 只对API路径生效
    return !req.path.startsWith(prefix);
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
app.use(express.static(path.resolve(__dirname, "./public/dist")));

//初始化程序配置
initManager.initCore(app);

app.listen(process.env.NODE_APP_PORT, () => {
  // process nextTick
  chalkSUCCESS(`express is listening in http://localhost:${process.env.NODE_APP_PORT}`);
});

module.exports = app;
