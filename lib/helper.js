/**
 * @description 统一响应结果格式化
 * @description Unified response result formatter
 * @description 所有方法返回 { code, msg, data }，前端只需一套解析逻辑
 */
class FormatResult {
  /**
   * 成功响应
   * @param {*} data 业务数据，默认 null
   * @param {string} msg 提示信息
   * @param {number} code 业务状态码，200 成功
   */
  json(data = null, msg = "success", code = 200) {
    return { code, msg, data };
  }

  /**
   * 失败响应
   * @param {string} msg 错误信息
   * @param {number} code 业务错误码
   * @param {*} data 错误详情，默认 null
   */
  fail(msg = "操作失败", code = 9999, data = null) {
    return { code, msg, data };
  }

  /**
   * 分页响应
   * @param {Array} list 数据列表
   * @param {object} meta 分页信息 { current_page, per_page, total, total_pages }
   * @param {string} msg
   * @param {number} code
   */
  page(list = [], meta = {}, msg = "success", code = 200) {
    return { code, msg, data: { list, meta } };
  }
}

module.exports = { FormatResult };