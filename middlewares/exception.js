/**
 * @description 全局错误处理中间件
 * @description Global error handler
 */
const { HttpException } = require("@core/http/http-exception");
const { FormatResult } = require("@lib/helper");

const fmobj = new FormatResult();

const catchError = async (err, req, res, next) => {
  const request = `${req.method} ${req.path}`;

  if (err instanceof HttpException) {
    res.status(err.status).send({
      ...fmobj.fail(err.message, err.code),
      request,
    });
  } else {
    // 开发环境下打印原始错误堆栈，方便排查
    if (req.app.get("env") === "dev") {
      console.error(err);
    }
    res.status(500).send({
      ...fmobj.fail("未知错误", 9999),
      request,
    });
  }
};

module.exports = catchError;