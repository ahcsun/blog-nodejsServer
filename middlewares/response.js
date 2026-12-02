/**
 * @description 统一响应辅助方法，挂 res.success / res.page
 * @description Unified response helpers
 */
const { FormatResult } = require("@lib/helper");

const fmobj = new FormatResult();

module.exports = (req, res, next) => {
  // 成功响应：res.success(data, msg, code)
  res.success = (data = null, msg = "success", code = 200) => {
    res.status(200).send(fmobj.json(data, msg, code));
  };

  // 分页响应：res.page(list, meta, msg, code)
  res.page = (list = [], meta = {}, msg = "success", code = 200) => {
    res.status(200).send(fmobj.page(list, meta, msg, code));
  };

  next();
};